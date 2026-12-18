import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { ShrincsSigner } from "./signer";
import vectors from "./vectors.json";

const SIGNER = await ShrincsSigner.load(
	await readFile(new URL("../dist/shrincs.wasm", import.meta.url)).catch(() => {
		throw new Error(
			"No packages/shrincs/dist/shrincs.wasm. Build it with: bun run build:wasm:shrincs",
		);
	}),
);
const SEED = hexToBytes(vectors.seed);

describe("ShrincsSigner", () => {
	test("public key matches the vectors", () => {
		expect(bytesToHex(SIGNER.keyGen(SEED))).toBe(vectors.publicKey);
	});

	test.each(vectors.signatures.map((vector) => [vector.stateCounter ?? "stateless", vector]))(
		"signature %s matches the vectors",
		(_, { stateCounter, message, optRand, signature }) => {
			const sighash = hexToBytes(message);
			const signed =
				stateCounter === null
					? SIGNER.signStateless(SEED, sighash, optRand === null ? undefined : hexToBytes(optRand))
					: SIGNER.signStateful(SEED, stateCounter, sighash);

			expect(bytesToHex(signed)).toBe(signature);
		},
	);

	test("leaf past the tree is rejected", () => {
		expect(() => SIGNER.signStateful(SEED, 1_024, new Uint8Array(32))).toThrow(RangeError);
	});
});
