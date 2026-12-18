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
import { validateRecipientNetwork } from "../lwk/wallet/sendTransfer";
import { sentTransactions, TransactionRefusedError } from "../lwk/wallet/sentTransactions";
import { withAccountMnemonic } from "../lwk/wallet/withAccountMnemonic";
import { loadSmplxWasm } from "../smplx/loadSmplxWasm";
import { shrincsSource } from "./loadShrincsTools";
import { accountFingerprint, readPqHoldings } from "./pqHoldings";
import { withPqSigner } from "./pqSigner";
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
	const context = await readContext(send, await accountFingerprint(send.input, send.account));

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
		await accountFingerprint(send.input, send.account),
	);

	if (send.rawAssetId !== send.account.rawPolicyAssetId) {
		const held = context.request.coins
			.filter((coin) => coin.rawAssetId === send.rawAssetId)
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

	return withAccountMnemonic(input, (mnemonic) =>
		withPqSigner(input, mnemonic, async ({ fingerprint, sign }) => {
			try {
				const context = await readContext(send, fingerprint);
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
					sign,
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
			}
		}),
	);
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

	const [lwk, smplx, { coins, statefulLeaves }] = await Promise.all([
		loadLwkWasm(),
		loadSmplxWasm(),
		readPqHoldings(input, account, pq, fingerprint),
	]);
	const recipient = recipientOf(lwk, account, params.recipientAddress);

	return {
		request: {
			amountSats: BigInt(params.amount),
			coins,
			pq,
			rawAssetId,
			rawPolicyAssetId: account.rawPolicyAssetId,
			recipient,
			sendAll: params.sendAll === true,
			statefulLeaves,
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
