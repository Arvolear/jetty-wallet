import { hmac } from "@noble/hashes/hmac.js";
import { sha512 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";
import { HDKey } from "@scure/bip32";
import { mnemonicToSeedSync } from "@scure/bip39";

const SEED_BYTES = 48;
// Not 0, which other BIP85 tools use
const SEED_INDEX = 1_776;
const BIP85_HEX_APPLICATION = 128_169;
const BIP85_ENTROPY_KEY = utf8ToBytes("bip-entropy-from-k");

export type ShrincsKey = {
	fingerprint: string;
	seed: Uint8Array;
};

/** From the account's mnemonic, the one its Liquid descriptor uses. */
export function deriveShrincsKey(mnemonic: string): ShrincsKey {
	const root = HDKey.fromMasterSeed(mnemonicToSeedSync(mnemonic));

	try {
		return {
			fingerprint: fingerprintOf(root),
			seed: deriveBip85Hex(root, SEED_BYTES, SEED_INDEX),
		};
	} finally {
		root.wipePrivateData();
	}
}

/** Keys the leaf counter. */
export function shrincsFingerprint(mnemonic: string): string {
	const root = HDKey.fromMasterSeed(mnemonicToSeedSync(mnemonic));

	try {
		return fingerprintOf(root);
	} finally {
		root.wipePrivateData();
	}
}

/** BIP85 HEX: m/83696968'/128169'/{bytes}'/{index}'. */
export function deriveBip85Hex(root: HDKey, bytes: number, index: number): Uint8Array {
	const child = root.derive(`m/83696968'/${BIP85_HEX_APPLICATION}'/${bytes}'/${index}'`);

	try {
		if (!child.privateKey) {
			throw new Error("BIP85 needs a private key");
		}

		return hmac(sha512, BIP85_ENTROPY_KEY, child.privateKey).slice(0, bytes);
	} finally {
		child.wipePrivateData();
	}
}

function fingerprintOf(root: HDKey): string {
	return root.fingerprint.toString(16).padStart(8, "0");
}
