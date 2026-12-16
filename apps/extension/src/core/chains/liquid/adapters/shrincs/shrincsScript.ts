import { type ShrincsSigner, shrincsArguments } from "@jetty/shrincs";
import { bytesToHex } from "@noble/hashes/utils.js";

import { deriveShrincsKey } from "@/core/key-manager/shrincs/shrincsKey";
import type { ShrincsScript } from "@/core/key-manager/types";

import type { SmplxElements } from "../smplx/loadSmplxWasm";

export type ShrincsTools = {
	signer: ShrincsSigner;
	smplx: Pick<SmplxElements, "Program">;
	source: string;
};

/** The PQ script of an account on a network, from the account's mnemonic. */
export function deriveShrincsScript(
	tools: ShrincsTools,
	mnemonic: string,
	network: string,
): ShrincsScript {
	const { seed } = deriveShrincsKey(mnemonic);

	try {
		const publicKey = tools.signer.keyGen(seed);
		const program = new tools.smplx.Program(tools.source, shrincsArguments(publicKey));

		try {
			return {
				address: program.trAddress(network),
				publicKey: bytesToHex(publicKey),
				scriptPubKey: program.scriptPubkey(network),
			};
		} finally {
			program.free();
		}
	} finally {
		seed.fill(0);
	}
}
