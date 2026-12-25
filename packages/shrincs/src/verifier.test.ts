import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { smplx } from "./smplxWasmForTests";
import vectors from "./vectors.json";
import {
	EXTRA_PADDING_STACK_BYTES,
	shrincsArguments,
	shrincsWitness,
	STATEFUL_STACK_BYTES,
	STATELESS_STACK_BYTES,
} from "./verifier";

const NETWORK = "liquidtestnet";
const POLICY_ASSET = "144c654344aa716d6f3abcc1ca90e5641e4e2a7f633bc09fe3baf64585819a49";
const WALLET = new smplx.Wallet(
	"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
	NETWORK,
);
// The vectors sign fixed messages, so the program under test reads the message from a witness
const SOURCE = readFileSync(new URL("shrincs.simf", import.meta.url), "utf8").replace(
	"jet::sig_all_hash()",
	"witness::MSG",
);
const ARGUMENTS = shrincsArguments(hexToBytes(vectors.publicKey));
const PROGRAM = new smplx.Program(SOURCE, ARGUMENTS);
// Each spend runs the whole SHRINCS verification, which takes seconds on CI runners.
const TIMEOUT_MS = 30_000;
const STATEFUL = vectors.signatures.filter(({ signature }) => signature.startsWith("f5"));
const STATELESS = vectors.signatures.filter(({ signature }) => signature.startsWith("ff"));

function spend(message: string, signature: Uint8Array, extraPadding = false) {
	const dt = new smplx.DraftTransaction();

	dt.addProgramInput(
		"11".repeat(32),
		0,
		explicitTxOut(PROGRAM.scriptPubkey(NETWORK), 100_000n),
		SOURCE,
		ARGUMENTS,
	);
	dt.addOutput(WALLET.scriptPubKeyHex(), 90_000n, POLICY_ASSET);
	dt.setExternalWitness(
		0,
		(signature[0] === 0xff ? STATELESS_STACK_BYTES : STATEFUL_STACK_BYTES) +
			(extraPadding ? EXTRA_PADDING_STACK_BYTES : 0),
	);

	const prepared = WALLET.prepareStrictFee(dt, 100);

	prepared.setWitness(
		0,
		JSON.stringify({
			...JSON.parse(shrincsWitness(signature, { extraPadding })),
			MSG: { type: "u256", value: `0x${message}` },
		}),
	);

	return WALLET.finalizePrepared(prepared);
}

function explicitTxOut(script: string, sats: bigint): string {
	const internal = (POLICY_ASSET.match(/../g) ?? []).toReversed().join("");
	const length = (script.length / 2).toString(16).padStart(2, "0");

	return `01${internal}01${sats.toString(16).padStart(16, "0")}00${length}${script}`;
}

describe("shrincs.simf", () => {
	test.each(STATEFUL.map((vector) => [vector.stateCounter, vector]))(
		"stateful signature %d verifies",
		(_, { message, signature }) => {
			expect(() => spend(message, hexToBytes(signature))).not.toThrow();
		},
		TIMEOUT_MS,
	);

	test.each(
		STATELESS.map((vector) => [vector.optRand === null ? "deterministic" : "hedged", vector]),
	)(
		"%s stateless signature verifies",
		(_, { message, signature }) => {
			expect(() => spend(message, hexToBytes(signature))).not.toThrow();
		},
		TIMEOUT_MS,
	);

	test(
		"stateful signature with extra padding verifies",
		() => {
			const { message, signature } = STATEFUL[0] ?? { message: "", signature: "" };

			expect(() => spend(message, hexToBytes(signature), true)).not.toThrow();
		},
		TIMEOUT_MS,
	);

	test.each([
		["stateful", STATEFUL[0]],
		["stateless", STATELESS[0]],
	])(
		"%s signature over another message fails",
		(_, vector) => {
			const other = hexToBytes(vector?.message ?? "");

			other[0] ^= 1;

			expect(() => spend(bytesToHex(other), hexToBytes(vector?.signature ?? ""))).toThrow(
				"did not execute",
			);
		},
		TIMEOUT_MS,
	);

	test.each([
		["stateful", STATEFUL[0]],
		["stateless", STATELESS[0]],
	])(
		"%s signature with a changed last auth path node fails",
		(_, vector) => {
			const changed = hexToBytes(vector?.signature ?? "");

			changed[changed.length - 1] ^= 1;

			expect(() => spend(vector?.message ?? "", changed)).toThrow("did not execute");
		},
		TIMEOUT_MS,
	);
});
