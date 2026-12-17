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
	type Shortfall,
	toShownConfirmation,
	type TransactionDraft,
} from "@jetty/tx-manifest";

import { ShownAsset } from "@/common/Confirmation/ShownAsset";
import type { KeySourceId } from "@/core/accounts/application/account-registry/model/identifiers";
import type { KeyManagerState } from "@/core/key-manager/types";
import { createWalletMethod } from "@/core/wallet-methods/createWalletMethod";
import { WALLET_RPC_ERROR_REASONS, WalletRpcInvalidParamsError } from "@/core/wallet-rpc/errors";

import {
	type LiquidChainRecord,
	liquidChainLabel,
	smplxNetworkOf,
} from "../../../chains/LiquidChainRecord";
import {
	LIQUID_WALLET_RPC_METHODS,
	type LiquidPqSigning,
	type LiquidSpendFrom,
} from "../../../domain/LiquidRpc";
import type {
	LiquidFundingUtxo,
	LiquidUtxoSnapshot,
	LiquidWalletAccount,
} from "../../backends/LiquidWalletBackend";
import {
	accountNameOf,
	type KnownAsset,
	readKnownAssets,
	transactionReceipt,
} from "../../confirmationFacts";
import { resolveDappAccount } from "../../dappAccountScope";
import { chosenTargetBlocks, readSpeedRates } from "../../feeSpeeds";
import type { LiquidRpcMethodContext } from "../../LiquidRpcContext";
import { heldCoins, type SignedHold, type TransactionNote } from "../../signedHold";
import {
	PROCESS_CT_CONFIRMATION_KIND,
	type ProcessCtConfirmationData,
	type ProcessCtSpeed,
} from "./ProcessCtConfirmation";

export type LiquidProcessCtContext = LiquidRpcMethodContext;

/** A P2WPKH wallet input on Liquid, about 69 vB, rounded up. */
const EXTRA_INPUT_VBYTES = 70;

/** `pq` is the same action paid from the PQ address, present once the address is revealed. */
type SpeedReviews = {
	pq?: ManifestReview | ReviewRefusal;
	regular: ManifestReview | ReviewRefusal;
	targetBlocks: number;
}[];

/** `pqWallet` is the PQ wallet the PQ side was reviewed with. */
type ProcessCtReview = { pqWallet?: LiquidPqDraftWallet; speeds: SpeedReviews };

/** Signs a PQ input's sighash; a stateful signature takes the next leaf. */
export type LiquidPqSign = (stateful: boolean, sighashHex: string) => Promise<Uint8Array>;

type SignedTransaction = { feeSats: bigint; hex: string; txid: string };

/** The PQ wallet as a draft spends from: its key and how many inputs still sign stateful. */
export type LiquidPqDraftWallet = { publicKey: string; statefulLeaves: number };

/** What a dapp review may spend from the PQ address: confirmed coins no pending PQ spend holds. */
export type LiquidPqReviewWallet = LiquidPqDraftWallet & {
	address: string;
	coins: LiquidUtxoSnapshot[];
	scriptPubKey: string;
};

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
	/** With `pqWallet`, the draft's wallet inputs are the PQ wallet's coins. */
	estimateFee: (
		draft: TransactionDraft,
		feeRateSatsPerKvb: number,
		signingDerivationPath: string,
		pqWallet?: LiquidPqDraftWallet,
	) => bigint;
	sign: (
		mnemonic: string,
		review: ManifestReview,
		signingDerivationPath: string,
	) => SignedTransaction;
	/** Signs a review of the PQ side: each PQ input with `sign`, program inputs as the manifest says. */
	signPq: (
		mnemonic: string,
		review: ManifestReview,
		signingDerivationPath: string,
		pqWallet: LiquidPqDraftWallet,
		sign: LiquidPqSign,
	) => Promise<SignedTransaction>;
};

export type LiquidProcessCtDependencies = {
	broadcastTransaction: (
		account: LiquidWalletAccount,
		txHex: string,
		note: TransactionNote,
		from: LiquidSpendFrom,
	) => Promise<string>;
	contractTools: (network: string) => Promise<LiquidContractTools>;
	rememberTransaction: (
		account: LiquidWalletAccount,
		txHex: string,
		signedFor: SignedHold,
		from: LiquidSpendFrom,
	) => Promise<void>;
	readFeeRate: (chain: LiquidChainRecord) => ReadFeeRate;
	/** The account's PQ wallet on the context's chain; none before the PQ address is revealed. */
	readPqWallet: (
		context: LiquidProcessCtContext,
		account: LiquidWalletAccount,
	) => Promise<LiquidPqReviewWallet | undefined>;
	readTxOut: (chain: LiquidChainRecord) => ReadTxOut;
	readAddress: (chain: LiquidChainRecord) => Promise<ReadAddress>;
	resolveAccount: typeof resolveDappAccount;
	unblinder: (account: LiquidWalletAccount, scriptPubKeyHex: string) => Promise<Unblind>;
	walletKeyOf: (descriptor: string, index: number) => string;
	withPqSigner: <T>(
		context: LiquidProcessCtContext,
		account: LiquidWalletAccount,
		mnemonic: string,
		use: (sign: LiquidPqSign) => Promise<T>,
	) => Promise<T>;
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
	createWalletMethod<ActionRequest, LiquidProcessCtContext, ProcessCtReview, LiquidProcessCtResult>(
		{
			confirmation: async ({ context, params, review }) => ({
				data: {
					assets: await readKnownAssets(context, await dependencies.resolveAccount(context)),
					broadcast: params.broadcast,
					kind: PROCESS_CT_CONFIRMATION_KIND,
					network: liquidChainLabel(context.chain),
					...shownSides(review),
				} satisfies ProcessCtConfirmationData,
				title: "Perform a contract action?",
			}),
			execute: async ({ choice, context, params, review: reviewed }) => {
				const from = chosenFrom(choice);
				const { pqWallet, review } = chosenReview(reviewed, chosenTargetBlocks(choice), from);
				const network = requireNetwork(context);
				const account = await dependencies.resolveAccount(context);
				const tools = await dependencies.contractTools(network);
				const derivationPath = signingDerivationPathOf(context, account);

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
							pqWallet
								? dependencies.withPqSigner(context, account, mnemonic, (sign) =>
										tools.signPq(mnemonic, review, derivationPath, pqWallet, sign),
									)
								: tools.sign(mnemonic, review, derivationPath),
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
					await dependencies.rememberTransaction(
						account,
						hex,
						{
							...note,
							holding: heldCoins(
								review.inputOrder.flatMap((input) =>
									input.source === "wallet"
										? [{ amount: input.utxo.amount, asset: input.asset }]
										: [],
								),
							),
						},
						from,
					);

					return { broadcast: false, ...created, ...result };
				}

				return {
					broadcast: true,
					...created,
					...result,
					txid: await dependencies.broadcastTransaction(account, hex, note, from),
				};
			},
			id: LIQUID_WALLET_RPC_METHODS.PROCESS_CONFIDENTIAL_TRANSACTION,
			parse: parseRequest,
			receipt: async ({ choice, context, result, review: reviewed }) => {
				const { review } = chosenReview(reviewed, chosenTargetBlocks(choice), chosenFrom(choice));
				const shown = toShownConfirmation(review.confirmation);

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
				const derivationPath = signingDerivationPathOf(context, account);
				const regular: ReviewDependencies["wallet"] = {
					address: signingAddress.explicit,
					holdingsOf: (asset) => fundable(context, account, asset),
					key: dependencies.walletKeyOf(account.descriptor, signingAddress.index),
					scriptPubKeyHex: walletScriptPubKeyHex,
					unblind: await dependencies.unblinder(account, walletScriptPubKeyHex),
				};
				const reviewAt = (feeRateSatsPerKvb: number, pq?: LiquidPqReviewWallet) =>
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
						estimateFee: (draft, rate) => tools.estimateFee(draft, rate, derivationPath, pq),
						wallet: pq ? pqReviewWallet(pq) : regular,
					});

				const rates = await readSpeedRates(context.chain, dependencies.readFeeRate(context.chain));
				const distinct = [...new Set(rates.map(({ feeRateSatsPerKvb }) => feeRateSatsPerKvb))];
				// A PQ wallet that cannot be read leaves the regular side alone.
				const pq = await dependencies.readPqWallet(context, account).catch(() => undefined);
				const [results, pqResults] = await Promise.all([
					Promise.all(distinct.map((rate) => reviewAt(rate))),
					pq ? Promise.all(distinct.map((rate) => reviewAt(rate, pq))) : undefined,
				]);
				const refused = results.find(isRefusal);

				// The request fails only when neither side builds the action.
				if (refused !== undefined && (!pqResults || pqResults.some(isRefusal))) {
					const error = new WalletRpcInvalidParamsError(
						refused.reason,
						{ reject: refused.reject },
						WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
					);
					const known = await readKnownAssets(context, account);

					if (refused.shortfall) {
						error.walletMessage = shortfallSentence(
							refused.shortfall,
							account.rawPolicyAssetId,
							known,
						);
					}

					const covering = await pqCoinsCovering(
						distinct.flatMap((rate, index) => {
							const result = results[index]!;

							return isRefusal(result) ? [{ rate, refused: result }] : [];
						}),
						account.rawPolicyAssetId,
						pq?.coins ?? [],
					);

					if (covering) {
						error.notice = {
							asset: { id: covering.asset, ...known[covering.asset] },
							held: covering.held,
							kind: "pq-coins",
							missing: covering.missing,
						};
					}

					throw error;
				}

				return {
					...(pq && { pqWallet: { publicKey: pq.publicKey, statefulLeaves: pq.statefulLeaves } }),
					speeds: rates.map(({ feeRateSatsPerKvb, targetBlocks }) => {
						const at = distinct.indexOf(feeRateSatsPerKvb);

						return {
							...(pqResults && { pq: pqResults[at]! }),
							regular: results[at]!,
							targetBlocks,
						};
					}),
				};
			},
			spends: true,
		},
	);

/** The confirmation's `from` picks the side; anything but "pq" is the regular wallet. */
function chosenFrom(choice: unknown): LiquidSpendFrom {
	return typeof choice === "object" &&
		choice !== null &&
		(choice as { from?: unknown }).from === "pq"
		? "pq"
		: "descriptor";
}

function chosenReview(
	{ pqWallet, speeds }: ProcessCtReview,
	targetBlocks: number,
	from: LiquidSpendFrom,
): { pqWallet?: LiquidPqDraftWallet; review: ManifestReview } {
	const speed = speeds.find((reviewed) => reviewed.targetBlocks === targetBlocks)!;
	const outcome = from === "pq" ? speed.pq : speed.regular;

	if (outcome === undefined || (from === "pq" && !pqWallet)) {
		throw new WalletRpcInvalidParamsError(
			"This account has no PQ address on this network.",
			undefined,
			WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
		);
	}

	if (isRefusal(outcome)) {
		throw new WalletRpcInvalidParamsError(
			outcome.reason,
			{ reject: outcome.reject },
			WALLET_RPC_ERROR_REASONS.INVALID_MANIFEST_REQUEST,
		);
	}

	return { ...(from === "pq" && { pqWallet }), review: outcome };
}

/** The sides that build the action; a side that cannot is left out. */
function shownSides({
	pqWallet,
	speeds,
}: ProcessCtReview): Pick<ProcessCtConfirmationData, "pq" | "regular"> {
	const regularSide = shownSpeeds(
		speeds.map(({ regular, targetBlocks }) => ({ outcome: regular, targetBlocks })),
	);
	const pqSide =
		pqWallet && shownSpeeds(speeds.map(({ pq, targetBlocks }) => ({ outcome: pq!, targetBlocks })));

	return { ...(pqSide && { pq: pqSide }), ...(regularSide && { regular: regularSide }) };
}

function shownSpeeds(
	speeds: { outcome: ManifestReview | ReviewRefusal; targetBlocks: number }[],
): ProcessCtSpeed[] | undefined {
	if (speeds.some(({ outcome }) => isRefusal(outcome))) return undefined;

	return speeds.map(({ outcome, targetBlocks }) => {
		const review = outcome as ManifestReview;

		return {
			shown: toShownConfirmation(review.confirmation),
			targetBlocks,
		};
	});
}

/** The shortfall in the asset's own units, as the wallet shows it. */
function shortfallSentence(
	{ asset, heldSats, neededSats }: Shortfall,
	rawPolicyAssetId: string,
	known: Record<string, KnownAsset>,
): string {
	const shown = ShownAsset.of(asset, known);
	const needs = asset === rawPolicyAssetId.toLowerCase() ? "needs, fee included" : "needs";

	return `This account holds ${shown.amountWithLabel(heldSats)} of the ${shown.amountWithLabel(neededSats)} this action ${needs}.`;
}

/** How each wallet input of a PQ draft signs, by input index: stateful while leaves remain. */
export function pqSigningOf(
	draft: TransactionDraft,
	statefulLeaves: number,
): Map<number, LiquidPqSigning> {
	const signing = new Map<number, LiquidPqSigning>();

	for (const [index, planned] of draft.inputOrder.entries()) {
		if (planned.source === "wallet") {
			signing.set(index, signing.size < statefulLeaves ? "stateful" : "stateless");
		}
	}

	return signing;
}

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

/**
 * What the confirmed PQ coins hold of the short asset, and what to send so the action completes,
 * when the PQ coins cover that. The highest fee rate misses the most, so the amount suits every
 * speed. An L-BTC shortfall also pays for the extra input the sent coins add to the action.
 */
function pqCoinsCovering(
	refusals: { rate: number; refused: ReviewRefusal }[],
	rawPolicyAssetId: string,
	pqCoins: LiquidUtxoSnapshot[],
): { asset: string; held: string; missing: string } | undefined {
	const worst = refusals
		.filter(({ refused }) => refused.shortfall !== undefined)
		.toSorted((a, b) => b.rate - a.rate)[0];
	const shortfall = worst?.refused.shortfall;

	if (!worst || !shortfall) return undefined;

	const extraInputFee =
		shortfall.asset === rawPolicyAssetId.toLowerCase()
			? BigInt(Math.ceil((EXTRA_INPUT_VBYTES * worst.rate) / 1000))
			: 0n;
	const missing = shortfall.neededSats - shortfall.heldSats + extraInputFee;

	const held = pqCoins
		.filter((coin) => coin.rawAssetId === shortfall.asset)
		.reduce((sum, coin) => sum + BigInt(coin.amountSats), 0n);

	return held >= missing
		? { asset: shortfall.asset, held: held.toString(), missing: missing.toString() }
		: undefined;
}

/** The PQ address as a review's wallet: no Schnorr key, and every output stays explicit. */
function pqReviewWallet(pq: LiquidPqReviewWallet): ReviewDependencies["wallet"] {
	return {
		address: pq.address,
		explicitOnly: true,
		holdingsOf: (asset) =>
			pq.coins
				.filter((coin) => coin.rawAssetId === asset)
				.map(({ amountSats, scriptPubKey, txOut, txid, vout }) => ({
					amount: amountSats,
					scriptPubKeyHex: scriptPubKey,
					txOut,
					txid,
					vout,
				})),
		scriptPubKeyHex: pq.scriptPubKey,
	};
}

/** The wallet's own outputs in one asset, as the review selects from. */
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
