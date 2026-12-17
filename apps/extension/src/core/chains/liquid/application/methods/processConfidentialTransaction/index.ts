import {
	isRefusal,
	type ManifestReview,
	type ActionRequest,
	parseActionRequest,
	type ReadAddress,
	type ReadFeeRate,
	Refusal,
	type ReadTxOut,
	type ReviewDependencies,
	type ReviewRefusal,
	reviewManifestAction,
	type Unblind,
	type SelectableUtxo,
	toShownConfirmation,
	type TransactionDraft,
} from "@jetty/tx-manifest";

import type { KeySourceId } from "@/core/accounts/application/account-registry/model/identifiers";
import type { KeyManagerState } from "@/core/key-manager/types";
import { createWalletMethod } from "@/core/wallet-methods/createWalletMethod";
import { WALLET_RPC_ERROR_REASONS, WalletRpcInvalidParamsError } from "@/core/wallet-rpc/errors";

import {
	type LiquidChainRecord,
	liquidChainLabel,
	smplxNetworkOf,
} from "../../../chains/LiquidChainRecord";
import { LIQUID_WALLET_RPC_METHODS } from "../../../domain/LiquidRpc";
import type {
	LiquidFundingUtxo,
	LiquidUtxoSnapshot,
	LiquidWalletAccount,
} from "../../backends/LiquidWalletBackend";
import { accountNameOf, readKnownAssets, transactionReceipt } from "../../confirmationFacts";
import { resolveDappAccount } from "../../dappAccountScope";
import { chosenTargetBlocks, readSpeedRates } from "../../feeSpeeds";
import type { LiquidRpcMethodContext } from "../../LiquidRpcContext";
import { heldCoins, type SignedHold, type TransactionNote } from "../../signedHold";
import {
	PROCESS_CT_CONFIRMATION_KIND,
	type ProcessCtConfirmationData,
} from "./ProcessCtConfirmation";

export type LiquidProcessCtContext = LiquidRpcMethodContext;

/** A P2WPKH wallet input on Liquid, about 69 vB, rounded up. */
const EXTRA_INPUT_VBYTES = 70;

type SpeedReviews = { review: ManifestReview; targetBlocks: number }[];

export type LiquidProcessCtIssuance = {
	entropy: string;
	input: string;
	issuedAsset: string;
	reissuanceToken: string;
};

export type LiquidProcessCtResult = {
	broadcast: boolean;
	deployment?: Record<string, string>;
	feeSats: string;
	issuances?: LiquidProcessCtIssuance[];
	transactionHex: string;
	txid: string;
};

const EXTERNAL_CHAIN = 0;

export type LiquidContractTools = {
	compiler: ReviewDependencies["compiler"];
	estimateFee: (
		draft: TransactionDraft,
		feeRateSatsPerKvb: number,
		signingDerivationPath: string,
	) => bigint;
	sign: (
		mnemonic: string,
		review: ManifestReview,
		signingDerivationPath: string,
	) => { feeSats: bigint; hex: string; txid: string };
};

export type LiquidProcessCtDependencies = {
	broadcastTransaction: (
		account: LiquidWalletAccount,
		txHex: string,
		note: TransactionNote,
	) => Promise<string>;
	contractTools: (network: string) => Promise<LiquidContractTools>;
	rememberTransaction: (
		account: LiquidWalletAccount,
		txHex: string,
		signedFor: SignedHold,
	) => Promise<void>;
	readFeeRate: (chain: LiquidChainRecord) => ReadFeeRate;
	/** The account's PQ coins on the context's chain; none before the PQ address is revealed. */
	readPqCoins: (
		context: LiquidProcessCtContext,
		account: LiquidWalletAccount,
	) => Promise<LiquidUtxoSnapshot[]>;
	readTxOut: (chain: LiquidChainRecord) => ReadTxOut;
	readAddress: (chain: LiquidChainRecord) => Promise<ReadAddress>;
	resolveAccount: typeof resolveDappAccount;
	unblinder: (account: LiquidWalletAccount, scriptPubKeyHex: string) => Promise<Unblind>;
	walletKeyOf: (descriptor: string, index: number) => string;
	withMnemonic: <T>(
		input: {
			accountGroupIndex?: number;
			chain: LiquidChainRecord;
			keyManagerState: KeyManagerState;
			keySourceId?: KeySourceId;
		},
		use: (mnemonic: string) => Promise<T>,
	) => Promise<T>;
};

export const createProcessLiquidConfidentialTransaction = (
	dependencies: LiquidProcessCtDependencies,
) =>
	createWalletMethod<ActionRequest, LiquidProcessCtContext, SpeedReviews, LiquidProcessCtResult>({
		confirmation: async ({ context, params, review }) => ({
			data: {
				assets: await readKnownAssets(context, await dependencies.resolveAccount(context)),
				broadcast: params.broadcast,
				kind: PROCESS_CT_CONFIRMATION_KIND,
				network: liquidChainLabel(context.chain),
				speeds: review.map(({ review: atSpeed, targetBlocks }) => ({
					shown: toShownConfirmation(atSpeed.confirmation),
					targetBlocks,
				})),
			} satisfies ProcessCtConfirmationData,
			title: "Perform a contract action?",
		}),
		execute: async ({ choice, context, params, review: speeds }) => {
			const targetBlocks = chosenTargetBlocks(choice);
			const review = speeds.find((speed) => speed.targetBlocks === targetBlocks)!.review;
			const network = requireNetwork(context);
			const account = await dependencies.resolveAccount(context);
			const tools = await dependencies.contractTools(network);

			const signed = await refusedAsRpcError(() =>
				dependencies.withMnemonic(
					{
						...(account.accountGroupIndex === undefined
							? {}
							: { accountGroupIndex: account.accountGroupIndex }),
						chain: context.chain,
						keyManagerState: context.keyManagerState,
						...(account.keySourceId === undefined ? {} : { keySourceId: account.keySourceId }),
					},
					async (mnemonic) =>
						tools.sign(mnemonic, review, signingDerivationPathOf(context, account)),
				),
			);

			if (signed.feeSats !== review.estimatedFeeSats) {
				throw new WalletRpcInvalidParamsError(
					`The signed transaction pays a fee of ${signed.feeSats} sats, and the fee shown ` +
						`was ${review.estimatedFeeSats} sats.`,
					{ reject: "built-something-else" },
					WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
				);
			}

			const { feeSats, hex, txid } = signed;
			const result = { feeSats: feeSats.toString(), transactionHex: hex, txid };
			const created = {
				...(review.deployment === undefined ? {} : { deployment: review.deployment }),
				...(review.issuances.length === 0 ? {} : { issuances: review.issuances.map(issuanceOf) }),
			};

			const note = { action: params.action, origin: context.requester?.origin ?? "" };

			if (!params.broadcast) {
				await dependencies.rememberTransaction(account, hex, {
					...note,
					holding: heldCoins(
						review.inputOrder.flatMap((input) =>
							input.source === "wallet" ? [{ amount: input.utxo.amount, asset: input.asset }] : [],
						),
					),
				});

				return { broadcast: false, ...created, ...result };
			}

			return {
				broadcast: true,
				...created,
				...result,
				txid: await dependencies.broadcastTransaction(account, hex, note),
			};
		},
		id: LIQUID_WALLET_RPC_METHODS.PROCESS_CONFIDENTIAL_TRANSACTION,
		parse: parseRequest,
		receipt: async ({ choice, context, result, review: speeds }) => {
			const targetBlocks = chosenTargetBlocks(choice);
			const shown = toShownConfirmation(
				speeds.find((speed) => speed.targetBlocks === targetBlocks)!.review.confirmation,
			);

			return transactionReceipt(context, await dependencies.resolveAccount(context), {
				changes: shown.netEffect.map((effect) => ({
					amount: effect.sats.value,
					asset: effect.asset.value,
				})),
				feeSats: shown.feeSats.value,
				txid: result.broadcast ? result.txid : undefined,
			});
		},
		review: async ({ context, params }) => {
			const network = requireNetwork(context);
			const account = await dependencies.resolveAccount(context);
			const tools = await dependencies.contractTools(network);

			await context.walletBackend.syncAccount(account);

			const readAddress = await dependencies.readAddress(context.chain);
			const signingAddress = context.walletBackend.getSigningAddress(account);
			const walletScriptPubKeyHex = readAddress(signingAddress.address).scriptPubKeyHex;
			const reviewAt = async (feeRateSatsPerKvb: number) =>
				reviewManifestAction(params, {
					accountLabel: accountNameOf(context, account),
					chain: {
						network,
						policyAsset: account.rawPolicyAssetId,
						readAddress,
						readChainTip: async () => context.walletBackend.getTipHeight(account),
						readFeeRate: async () => feeRateSatsPerKvb,
						readTxOut: dependencies.readTxOut(context.chain),
					},
					compiler: tools.compiler,
					estimateFee: (draft, rate) =>
						tools.estimateFee(draft, rate, signingDerivationPathOf(context, account)),
					wallet: {
						address: signingAddress.explicit,
						holdingsOf: (asset) => fundable(context, account, asset),
						key: dependencies.walletKeyOf(account.descriptor, signingAddress.index),
						scriptPubKeyHex: walletScriptPubKeyHex,
						unblind: await dependencies.unblinder(account, walletScriptPubKeyHex),
					},
				});

			const rates = await readSpeedRates(context.chain, dependencies.readFeeRate(context.chain));
			const distinct = [...new Set(rates.map(({ feeRateSatsPerKvb }) => feeRateSatsPerKvb))];
			const results = await Promise.all(distinct.map(reviewAt));
			const refused = results.find(isRefusal);

			if (refused !== undefined) {
				const error = new WalletRpcInvalidParamsError(
					refused.reason,
					{ reject: refused.reject },
					WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
				);

				const covering = await pqCoinsCovering(
					distinct.flatMap((rate, index) => {
						const result = results[index]!;

						return isRefusal(result) ? [{ rate, refused: result }] : [];
					}),
					account.rawPolicyAssetId,
					() => dependencies.readPqCoins(context, account),
				);

				if (covering) {
					const known = (await readKnownAssets(context, account))[covering.asset];

					error.notice = {
						asset: { id: covering.asset, ...known },
						held: covering.held,
						kind: "pq-coins",
						missing: covering.missing,
					};
				}

				throw error;
			}

			return rates.map(({ feeRateSatsPerKvb, targetBlocks }) => ({
				review: results[distinct.indexOf(feeRateSatsPerKvb)] as ManifestReview,
				targetBlocks,
			}));
		},
		spends: true,
	});

async function refusedAsRpcError<T>(run: () => Promise<T>): Promise<T> {
	try {
		return await run();
	} catch (error) {
		if (error instanceof Refusal) {
			throw new WalletRpcInvalidParamsError(
				error.reason,
				{ reject: error.reject },
				WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
			);
		}

		throw error;
	}
}

function issuanceOf({
	asset,
	entropy,
	inputId,
	reissuanceToken,
}: ManifestReview["issuances"][number]): LiquidProcessCtIssuance {
	return { entropy, input: inputId, issuedAsset: asset, reissuanceToken };
}

function parseRequest(params: unknown): ActionRequest {
	const parsed = parseActionRequest(params);

	if (!parsed.ok) {
		throw new WalletRpcInvalidParamsError(
			parsed.malformed.message,
			parsed.malformed.details,
			WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
		);
	}

	return parsed.request;
}

/** The wallet's own outputs in one asset, as the review selects from. */
/**
 * What the confirmed PQ coins hold of the short asset, and what to send so the action completes,
 * when the PQ coins cover that. The highest fee rate misses the most, so the amount suits every
 * speed. An L-BTC shortfall also pays for the extra input the sent coins add to the action.
 */
async function pqCoinsCovering(
	refusals: { rate: number; refused: ReviewRefusal }[],
	rawPolicyAssetId: string,
	readPqCoins: () => Promise<LiquidUtxoSnapshot[]>,
): Promise<{ asset: string; held: string; missing: string } | undefined> {
	const worst = refusals
		.filter(({ refused }) => refused.shortfall !== undefined)
		.toSorted((a, b) => b.rate - a.rate)[0];
	const shortfall = worst?.refused.shortfall;

	if (!worst || !shortfall) return undefined;

	const extraInputFee =
		shortfall.asset === rawPolicyAssetId.toLowerCase()
			? BigInt(Math.ceil((EXTRA_INPUT_VBYTES * worst.rate) / 1000))
			: 0n;
	const missing = shortfall.missingSats + extraInputFee;

	try {
		const held = (await readPqCoins())
			.filter((coin) => coin.rawAssetId === shortfall.asset && coin.height !== null)
			.reduce((sum, coin) => sum + BigInt(coin.amountSats), 0n);

		return held >= missing
			? { asset: shortfall.asset, held: held.toString(), missing: missing.toString() }
			: undefined;
	} catch {
		return undefined;
	}
}

function fundable(
	context: LiquidProcessCtContext,
	account: LiquidWalletAccount,
	rawAssetId: string,
): SelectableUtxo[] {
	const held: LiquidFundingUtxo[] = [
		...context.walletBackend.getExplicitUtxos(account, rawAssetId),
		...context.walletBackend.getFundingUtxos(account, rawAssetId),
	];

	const selectable: SelectableUtxo[] = [];

	// Unconfirmed coins are spendable too, as in the regular send.
	for (const { blindingSecrets, derivationPath, scriptPubKey, ...utxo } of held) {
		const candidate: SelectableUtxo = { ...utxo, scriptPubKeyHex: scriptPubKey };

		if (blindingSecrets) {
			candidate.blindingSecretsJson = JSON.stringify(blindingSecrets);
		}

		if (derivationPath) {
			candidate.derivationPath = derivationPath;
		}

		selectable.push(candidate);
	}

	return selectable;
}

function signingDerivationPathOf(
	context: LiquidProcessCtContext,
	account: LiquidWalletAccount,
): string {
	return `${EXTERNAL_CHAIN}/${context.walletBackend.getSigningAddress(account).index}`;
}

function requireNetwork(context: LiquidProcessCtContext): string {
	const network = smplxNetworkOf(context.chain);

	if (!network) {
		throw new WalletRpcInvalidParamsError(
			`Contract actions are not supported on ${context.chain.settings.network}.`,
			undefined,
			WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
		);
	}

	return network;
}
