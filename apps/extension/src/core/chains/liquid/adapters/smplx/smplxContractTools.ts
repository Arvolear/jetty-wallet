import { shrincsArguments } from "@jetty/shrincs";
import { Refusal } from "@jetty/tx-manifest";
import { hexToBytes } from "@noble/hashes/utils.js";

import type {
	LiquidContractTools,
	LiquidPqDraftWallet,
} from "../../application/methods/processConfidentialTransaction";
import { assembleReviewedTransaction, type PqDraftInputs } from "./assembleReviewedTransaction";
import {
	createSmplxProgramAbi,
	createSmplxProgramCompiler,
	createSmplxScriptHasher,
} from "./compileProgramWithSmplx";
import { SMPLX_COMPILER_VERSIONS } from "./compilerVersion";
import { loadSmplxWasm } from "./loadSmplxWasm";

// Any valid key sizes a confidential output; fee estimates never sign.
const SIZING_BLINDING_KEY = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";

// smplx's SingleBlindedOutput error
const SINGLE_BLINDED_OUTPUT =
	"The only blinded output of a transaction without confidential inputs";

/** `shrincsSource` sizes PQ wallet inputs; without the source, a PQ draft is refused. */
export function smplxContractTools(load = loadSmplxWasm, shrincsSource?: string) {
	return async (network: string): Promise<LiquidContractTools> => {
		const smplx = (await load()).elements;

		return {
			compiler: {
				abi: createSmplxProgramAbi(smplx),
				compile: createSmplxProgramCompiler(smplx),
				scriptHashOf: createSmplxScriptHasher(smplx, network),
				versions: SMPLX_COMPILER_VERSIONS,
			},

			estimateFee(draft, feeRateSatsPerKvb, signingDerivationPath, pqWallet) {
				try {
					return assembleReviewedTransaction(
						draft,
						{
							blindingPublicKeyHex: SIZING_BLINDING_KEY,
							...(pqWallet && { pqWallet: pqDraftInputs(pqWallet, shrincsSource) }),
							signingDerivationPath,
							smplx,
						},
						(dt) => smplx.Wallet.estimateStrictFee(dt, network, feeRateSatsPerKvb),
					);
				} catch (error) {
					if (!String(error).includes(SINGLE_BLINDED_OUTPUT)) throw error;

					throw new Refusal(
						`"${draft.action}" blinds only one output and spends no confidential input, so anyone could work out the blinded amount and asset.`,
					);
				}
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
