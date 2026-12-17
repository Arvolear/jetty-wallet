import { STATEFUL_LEAVES } from "@jetty/shrincs";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { deriveShrincsKey } from "@/core/key-manager/shrincs/shrincsKey";
import { takeShrincsLeaf } from "@/core/key-manager/shrincs/shrincsState";
import {
	WALLET_RPC_ERROR_REASONS,
	WalletRpcInvalidParamsError,
	WalletRpcResourceUnavailableError,
} from "@/core/wallet-rpc/errors";

import type {
	LiquidWalletAccount,
	ResolveLiquidWalletAccountInput,
} from "../../application/backends/LiquidWalletBackend";
import {
	DEFAULT_FEE_RATE_SATS_PER_KVB,
	type SpeedQuote,
	type SpeedRate,
} from "../../application/feeSpeeds";
import type { TransactionNote } from "../../application/signedHold";
import { smplxNetworkOf } from "../../chains/LiquidChainRecord";
import type {
	LiquidEstimateMaxSendResult,
	LiquidSendTransferResult,
	LiquidTransferFee,
	ParsedLiquidSendTransferParams,
} from "../../domain/LiquidRpc";
import { loadLwkWasm } from "../lwk/loadLwkWasm";
import { getSyncWorkerClient } from "../lwk/sync-worker/createSyncWorkerClient";
import { fetchPqTransactions } from "../lwk/sync-worker/fetchPqTransactions";
import { type PqTransaction, readPqWallet } from "../lwk/sync-worker/readPqWallet";
import { validateRecipientNetwork } from "../lwk/wallet/sendTransfer";
import { sentTransactions, TransactionRefusedError } from "../lwk/wallet/sentTransactions";
import { withAccountMnemonic } from "../lwk/wallet/withAccountMnemonic";
import { loadSmplxWasm } from "../smplx/loadSmplxWasm";
import { shrincsSource } from "./loadShrincsTools";
import { createPqPlanner, type PqTools, type PqTransferRequest, signPqPlan } from "./pqTransaction";
import { readPqScript } from "./revealPqAddress";

type PqSend = {
	account: LiquidWalletAccount;
	input: ResolveLiquidWalletAccountInput;
	params: ParsedLiquidSendTransferParams;
	rawAssetId: string;
};

type PqContext = {
	request: PqTransferRequest;
	tools: PqTools;
};

export async function quotePqTransferSpeeds(
	send: PqSend,
	rates: SpeedRate[],
): Promise<SpeedQuote[]> {
	const context = await readContext(send, await accountFingerprint(send.input));

	const planAt = createPqPlanner(context.tools, context.request);

	return rates.map(({ feeRateSatsPerKvb, targetBlocks }) => {
		const plan = planAt(feeRateSatsPerKvb);

		return {
			amount: plan.recipientSats.toString(),
			feeRateSatsPerKvb,
			feeSats: plan.feeSats.toString(),
			pqSigning: plan.inputs.map((input) => input.signing),
			targetBlocks,
		};
	});
}

export async function estimatePqMaxSend(send: PqSend): Promise<LiquidEstimateMaxSendResult> {
	const context = await readContext(
		{ ...send, params: { ...send.params, amount: "0", sendAll: true } },
		await accountFingerprint(send.input),
	);

	if (send.rawAssetId !== send.account.rawPolicyAssetId) {
		const held = context.request.coins
			.filter((coin) => coin.rawAssetId === send.rawAssetId && coin.height !== null)
			.reduce((total, coin) => total + BigInt(coin.amountSats), 0n);

		return { feeSats: "0", maxAmount: held.toString() };
	}

	try {
		const plan = createPqPlanner(context.tools, context.request)(DEFAULT_FEE_RATE_SATS_PER_KVB);

		return { feeSats: plan.feeSats.toString(), maxAmount: plan.recipientSats.toString() };
	} catch (error) {
		if (error instanceof WalletRpcInvalidParamsError) return { feeSats: "0", maxAmount: "0" };

		throw error;
	}
}

export function sendPqTransfer(
	send: PqSend,
	fee?: LiquidTransferFee,
	note?: TransactionNote,
): Promise<LiquidSendTransferResult> {
	const feeRate = fee?.feeRateSatsPerKvb ?? DEFAULT_FEE_RATE_SATS_PER_KVB;
	const { input } = send;

	return withAccountMnemonic(input, async (mnemonic) => {
		const key = deriveShrincsKey(mnemonic);

		try {
			const context = await readContext(send, key.fingerprint);
			const plan = createPqPlanner(context.tools, context.request)(feeRate);

			if (fee !== undefined && plan.feeSats.toString() !== fee.feeSats) {
				throw new WalletRpcInvalidParamsError(
					"The network fee changed. Please review the transfer again.",
					{ feeSats: fee.feeSats },
					WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
				);
			}

			const hex = await signPqPlan(
				context.tools,
				context.request.pq,
				plan,
				mnemonic,
				feeRate,
				async (leafNeeded, sighashHex) => {
					const leaf = leafNeeded ? await takeLeaf(input, key.fingerprint) : null;

					return hexToBytes(
						await getSyncWorkerClient().signShrincs({
							leaf,
							seedHex: bytesToHex(key.seed),
							sighashHex,
						}),
					);
				},
			);

			return { txid: await sentTransactions.broadcast(send.account, hex, note, "pq") };
		} catch (error) {
			if (
				error instanceof WalletRpcInvalidParamsError ||
				error instanceof TransactionRefusedError
			) {
				throw error;
			}

			const failure = new WalletRpcResourceUnavailableError(
				"Could not sign and broadcast the PQ transfer.",
				undefined,
				WALLET_RPC_ERROR_REASONS.WALLET_TRANSFER_FAILED,
			);

			failure.cause = error;

			throw failure;
		} finally {
			key.seed.fill(0);
		}
	});
}

async function takeLeaf(
	input: ResolveLiquidWalletAccountInput,
	fingerprint: string,
): Promise<number> {
	const leaf =
		input.updateKeyManagerState && input.keySourceId
			? await takeShrincsLeaf(input.updateKeyManagerState, input.keySourceId, fingerprint)
			: null;

	if (leaf === null) {
		throw new WalletRpcInvalidParamsError(
			"The PQ signing state changed. Please review the transfer again.",
			undefined,
			WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
		);
	}

	return leaf;
}

async function readContext(send: PqSend, fingerprint: string): Promise<PqContext> {
	const { account, input, params, rawAssetId } = send;
	const pq = readPqScript(input);
	const network = smplxNetworkOf(input.chain);

	if (!pq || !network) {
		throw new WalletRpcInvalidParamsError(
			"This account has no PQ address on this network.",
			{ chainId: input.chain.id },
			WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
		);
	}

	const [lwk, smplx, transactions] = await Promise.all([
		loadLwkWasm(),
		loadSmplxWasm(),
		fetchPqTransactions(input.chain, pq.address),
	]);
	const recipient = recipientOf(lwk, account, params.recipientAddress);
	const seen = new Set(transactions.map(({ txid }) => txid));
	const held = sentTransactions
		.pqUnseen(input.chain.id, seen)
		.map((sent): PqTransaction => ({ ...sent, height: null, timestamp: null }));
	const shrincs = input.keyManagerState.shrincs;
	const nextLeaf = shrincs?.nextLeaves[fingerprint] ?? 0;
	const stateful = input.keySourceId && shrincs?.statefulKeySources.includes(input.keySourceId);

	return {
		request: {
			amountSats: BigInt(params.amount),
			coins: readPqWallet(pq, [...transactions, ...held]).utxos,
			pq,
			rawAssetId,
			rawPolicyAssetId: account.rawPolicyAssetId,
			recipient,
			sendAll: params.sendAll === true,
			statefulLeaves: stateful ? Math.max(0, STATEFUL_LEAVES - nextLeaf) : 0,
		},
		tools: { network, smplx: smplx.elements, source: shrincsSource },
	};
}

function recipientOf(
	lwk: Awaited<ReturnType<typeof loadLwkWasm>>,
	account: LiquidWalletAccount,
	recipientAddress: string,
): PqTransferRequest["recipient"] {
	let address;

	try {
		address = new lwk.Address(recipientAddress);
	} catch {
		throw new WalletRpcInvalidParamsError(
			"Invalid Liquid recipient address.",
			{ recipientAddress },
			WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
		);
	}

	try {
		validateRecipientNetwork(account, address);

		const scriptPubKey = address.scriptPubkey().toString();
		const key = address.blindingPubkey()?.toString();

		if (key === undefined) return { scriptPubKey };

		// A random split hides how the payment was divided; the total stays public.
		return {
			blinding: { key, split: crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32 },
			scriptPubKey,
		};
	} finally {
		address.free();
	}
}

async function accountFingerprint(input: ResolveLiquidWalletAccountInput): Promise<string> {
	return withAccountMnemonic(input, (mnemonic) => {
		const { fingerprint, seed } = deriveShrincsKey(mnemonic);

		seed.fill(0);

		return fingerprint;
	});
}
