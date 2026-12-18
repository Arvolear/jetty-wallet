import { describe, expect, test } from "bun:test";

import { bytesToHex } from "@noble/hashes/utils.js";
import { HDKey } from "@scure/bip32";

import { deriveBip85Hex, deriveShrincsKey } from "./shrincsKey";

const MNEMONIC =
	"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

describe("SHRINCS key derivation", () => {
	test("BIP85 HEX matches the BIP85 test vector", () => {
		const root = HDKey.fromExtendedKey(
			"xprv9s21ZrQH143K2LBWUUQRFXhucrQqBpKdRRxNVq2zBqsx8HVqFk2uYo8kmbaLLHRdqtQpUm98uKfu3vca1LqdGhUtyoFnCNkfmXRyPXLjbKb",
		);

		expect(bytesToHex(deriveBip85Hex(root, 64, 0))).toBe(
			"492db4698cf3b73a5a24998aa3e9d7fa96275d85724a91e71aa2d645442f878555d078fd1f1f67e368976f04137b1f7a0d19232136ca50c44614af72b5582a5c",
		);
	});

	test("key has a 48-byte seed and the mnemonic's BIP32 fingerprint", () => {
		const { fingerprint, seed } = deriveShrincsKey(MNEMONIC);

		expect(fingerprint).toBe("73c5da0a");
		expect(seed.length).toBe(48);
	});
});
