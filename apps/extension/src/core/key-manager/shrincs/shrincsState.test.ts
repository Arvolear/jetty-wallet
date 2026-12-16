import { describe, expect, test } from "bun:test";

import { STATEFUL_LEAVES } from "@jetty/shrincs";

import type { KeySourceId } from "@/core/accounts/application/account-registry/model/identifiers";

import { addImportedSeedToKeyManagerState } from "../state/import-seed";
import { createLocalRootKeyManagerState } from "../state/local-root";
import { removeWalletFromKeyManagerState } from "../state/remove-wallet";
import type { KeyManagerState } from "../types";
import { reserveShrincsLeaf, takeShrincsLeaf } from "./shrincsState";

const FINGERPRINT = "73c5da0a";
const KEY_SOURCE = "key-source:test" as KeySourceId;

function wallet(source: "generated" | "imported"): KeyManagerState {
	return createLocalRootKeyManagerState({
		keySourceId: KEY_SOURCE,
		seedMaterial: "abandon about",
		source,
	});
}

function reserve(state: KeyManagerState) {
	return reserveShrincsLeaf(state, KEY_SOURCE, FINGERPRINT);
}

describe("SHRINCS leaves", () => {
	test("generated wallet reserves leaves in order", () => {
		const first = reserve(wallet("generated"));
		const second = reserve(first.state);

		expect([first.leaf, second.leaf]).toEqual([0, 1]);
		expect(second.state.shrincs?.nextLeaves[FINGERPRINT]).toBe(2);
	});

	test("imported wallet signs stateless", () => {
		expect(reserve(wallet("imported")).leaf).toBeNull();
	});

	test("used-up key signs stateless", () => {
		const state = wallet("generated");
		const usedUp = {
			...state,
			shrincs: {
				nextLeaves: { [FINGERPRINT]: STATEFUL_LEAVES },
				scripts: {},
				statefulKeySources: [KEY_SOURCE],
			},
		};

		expect(reserve(usedUp).leaf).toBeNull();
	});

	test("removed wallet signs stateless and keeps its counter", () => {
		const state = reserve(wallet("generated")).state;
		const walletId = Object.keys(state.accountModel.wallets)[0] as never;
		const withSecond = addImportedSeedToKeyManagerState(state, { seedMaterial: "zoo wrong" });
		const removed = removeWalletFromKeyManagerState(withSecond, { walletId });

		expect(removed.shrincs).toEqual({
			nextLeaves: { [FINGERPRINT]: 1 },
			scripts: {},
			statefulKeySources: [],
		});
	});

	test("taken leaf is persisted before it is returned", async () => {
		let persisted = wallet("generated");

		const leaf = await takeShrincsLeaf(
			async (update) => (persisted = update(persisted)),
			KEY_SOURCE,
			FINGERPRINT,
		);

		expect(leaf).toBe(0);
		expect(persisted.shrincs?.nextLeaves[FINGERPRINT]).toBe(1);
	});
});
