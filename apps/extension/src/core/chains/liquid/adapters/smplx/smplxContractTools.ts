import { shrincsArguments } from "@jetty/shrincs";
import { Refusal, type TransactionDraft } from "@jetty/tx-manifest";
import { hexToBytes } from "@noble/hashes/utils.js";

import { WalletRpcError } from "@/core/wallet-rpc/errors";

import type {
	LiquidContractTools,
	LiquidPqDraftWallet,
} from "../../application/methods/processConfidentialTransaction";
import { pqSigningOf } from "../../domain/pqSigning";
import { createFeeSizer, signPqDraft } from "../shrincs/pqTransaction";
import {
	asBuildFailure,
	assembleReviewedTransaction,
	buildReviewedDraft,
	type PqDraftInputs,
} from "./assembleReviewedTransaction";
import {
	createSmplxProgramAbi,
	createSmplxProgramCompiler,
	createSmplxScriptHasher,
} from "./compileProgramWithSmplx";
import { SMPLX_COMPILER_VERSIONS } from "./compilerVersion";
import { loadSmplxWasm } from "./loadSmplxWasm";

// Any valid key sizes a confidential output; fee estimates never sign.
const SIZING_BLINDING_KEY = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";

/** `shrincsSource` sizes PQ wallet inputs; without the source, a PQ draft is refused. */
export function smplxContractTools(load = loadSmplxWasm, shrincsSource?: string) {
	return async (network: string): Promise<LiquidContractTools> => {
		const smplx = (await load()).elements;
		const pqFeeOf = createFeeSizer();

		return {
			compiler: {
				abi: createSmplxProgramAbi(smplx),
				compile: createSmplxProgramCompiler(smplx),
				scriptHashOf: createSmplxScriptHasher(smplx, network),
				versions: SMPLX_COMPILER_VERSIONS,
			},

			estimateFee(draft, feeRateSatsPerKvb, signingDerivationPath, pqWallet) {
				if (blindsLoneOutput(draft)) {
					throw new Refusal(
						`"${draft.action}" blinds only one output and spends no confidential input, so anyone could work out the blinded amount and asset.`,
					);
				}

				const estimateAt = (rate: number) =>
					assembleReviewedTransaction(
						draft,
						{
							blindingPublicKeyHex: SIZING_BLINDING_KEY,
							...(pqWallet && { pqWallet: pqDraftInputs(pqWallet, shrincsSource) }),
							signingDerivationPath,
							smplx,
						},
						(dt) => smplx.Wallet.estimateStrictFee(dt, network, rate),
					);

				return pqWallet
					? pqFeeOf(sizeKey(draft, pqWallet), estimateAt, feeRateSatsPerKvb)
					: estimateAt(feeRateSatsPerKvb);
			},

			sign(mnemonic, review, signingDerivationPath) {
				const wallet = new smplx.Wallet(mnemonic, network);

				try {
					return assembleReviewedTransaction(
						review,
						{ blindingPublicKeyHex: wallet.blindingPublicKey(), signingDerivationPath, smplx },
						(dt) => {
							const result = wallet.finalizeStrictFee(dt, review.feeRateSatsPerKvb);

							try {
								return { feeSats: result.feeSats, hex: result.hex, txid: result.txid };
							} finally {
								result.free();
							}
						},
					);
				} finally {
					wallet.free();
				}
			},

			async signPq(mnemonic, review, signingDerivationPath, pqWallet, sign) {
				const pq = pqDraftInputs(pqWallet, shrincsSource);
				const wallet = new smplx.Wallet(mnemonic, network);

				try {
					const dt = buildReviewedDraft(review, {
						blindingPublicKeyHex: wallet.blindingPublicKey(),
						pqWallet: pq,
						signingDerivationPath,
						smplx,
					});

					try {
						return await signPqDraft(
							wallet,
							dt,
							review.feeRateSatsPerKvb,
							pqSigningOf(review, pq.statefulLeaves),
							sign,
						);
					} catch (error) {
						throw error instanceof WalletRpcError ? error : asBuildFailure(error);
					} finally {
						dt.free();
					}
				} finally {
					wallet.free();
				}
			},
		};
	};
}

function pqDraftInputs(
	{ publicKey, statefulLeaves }: LiquidPqDraftWallet,
	source: string | undefined,
): PqDraftInputs {
	if (source === undefined) {
		throw new Refusal("This wallet cannot size PQ inputs here.", "built-something-else");
	}

	return { argumentsJson: shrincsArguments(hexToBytes(publicKey)), source, statefulLeaves };
}

/** Everything a draft's size depends on; output amounts change with the fee and not the size. */
function sizeKey(draft: TransactionDraft, pqWallet: LiquidPqDraftWallet): string {
	return JSON.stringify(
		[
			draft.inputOrder,
			draft.issuances,
			draft.locktimeHeight ?? null,
			pqWallet,
			draft.outputs.map(({ sats: _, ...output }) => output),
		],
		(_, value: unknown) => (typeof value === "bigint" ? value.toString() : value),
	);
}

// smplx's SingleBlindedOutput rule, checked here to refuse without matching its error text.
function blindsLoneOutput(draft: TransactionDraft): boolean {
	const confidentialInput = draft.inputOrder.some((planned) =>
		planned.source === "program"
			? Boolean(planned.program.blindingSecretsJson)
			: planned.utxo.confidential === true,
	);

	return !confidentialInput && draft.outputs.filter(({ blinded }) => blinded).length === 1;
}
