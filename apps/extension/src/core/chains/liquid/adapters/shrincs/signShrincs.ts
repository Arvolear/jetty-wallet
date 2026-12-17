import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { loadShrincsSigner } from "./loadShrincsTools";

const OPT_RAND_BYTES = 16;

export type ShrincsSignInput = {
	/** Null signs stateless. */
	leaf: number | null;
	seedHex: string;
	sighashHex: string;
};

/**
 * Signs where the sync worker runs, off the service worker. Returns the signature as hex.
 * Stateless signing is hedged with fresh randomness, as FIPS 205 recommends.
 */
export async function signShrincs({
	leaf,
	seedHex,
	sighashHex,
}: ShrincsSignInput): Promise<string> {
	const signer = await loadShrincsSigner();
	const seed = hexToBytes(seedHex);

	try {
		const sighash = hexToBytes(sighashHex);

		return bytesToHex(
			leaf === null
				? signer.signStateless(
						seed,
						sighash,
						crypto.getRandomValues(new Uint8Array(OPT_RAND_BYTES)),
					)
				: signer.signStateful(seed, leaf, sighash),
		);
	} finally {
		seed.fill(0);
	}
}
