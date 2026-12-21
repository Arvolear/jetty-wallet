import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

import { lwk } from "../lwkWasmForTests";
import { type LwkUpdatesStore, WalletLog, type WalletLogStorage } from "./WalletLog";

const FIXTURES = new URL(
	"../../../../../../../../../lwk/lwk_wasm/test_data/update_with_mnemonic/",
	import.meta.url,
);

const TIMING = { freshMs: 0, limitMs: 1_000, staleMs: 0, tooSlow: () => new Error("too slow") };

const fixture = async (name: string) => (await readFile(new URL(name, FIXTURES), "utf8")).trim();

function memoryStorage(initial: [string, Uint8Array][] = []) {
	const entries = new Map(initial);
	const storage = {
		clear: () => entries.clear(),
		entries: () => [...entries.values()],
		load: async () => new Map(entries),
		put: (key, update) => {
			entries.set(key, update);
		},
		remove: (key) => {
			entries.delete(key);
		},
	} satisfies WalletLogStorage & { entries: () => Uint8Array[] };

	return storage;
}

async function fixtureWallet(storage?: WalletLogStorage) {
	const network = lwk.Network.testnet();
	const descriptor = new lwk.WolletDescriptor(await fixture("descriptor.txt"));
	const update = await fixture("update_serialized_encrypted.txt");
	const emptyWollet = () => new lwk.Wollet(network, descriptor);
	const createWollet = (store: LwkUpdatesStore) =>
		new lwk.WolletBuilder(network, descriptor).withExperimentalStore(store).build();

	return {
		emptyWollet,
		log: new WalletLog(createWollet, { storage, timing: TIMING }),
		update: () => lwk.Update.deserializeDecryptedBase64(update, descriptor),
	};
}

describe("WalletLog", () => {
	test("replaying the updates onto an empty wallet gives the same wallet state", async () => {
		const { emptyWollet, log, update } = await fixtureWallet();

		await log.sync(async () => update());

		const replayed = emptyWollet();
		const empty = replayed.status();

		WalletLog.replay(lwk, log.updates, replayed);

		expect(replayed.status()).not.toBe(empty);
		expect(replayed.status()).toBe(log.wollet.status());
		expect(replayed.transactions().length).toBe(log.wollet.transactions().length);
	});

	test("a log kept in storage is restored after a restart before the first scan", async () => {
		const storage = memoryStorage();
		const before = await fixtureWallet(storage);

		await before.log.sync(async () => before.update());

		const after = await fixtureWallet(storage);
		const scanned: boolean[] = [];

		await after.log.sync(async (wollet) => {
			scanned.push(wollet.neverScanned());

			return undefined;
		});

		expect(scanned).toEqual([false]);
		expect(after.log.wollet.status()).toBe(before.log.wollet.status());
		expect(storage.entries()).toEqual([...after.log.updates]);
	});

	test("a stored log that does not replay is dropped and the wallet scans from empty", async () => {
		const storage = memoryStorage([["000000000000", new Uint8Array([1, 2, 3])]]);
		const { log, update } = await fixtureWallet(storage);
		const scanned: boolean[] = [];

		await log.sync(async (wollet) => {
			scanned.push(wollet.neverScanned());

			return update();
		});

		expect(scanned).toEqual([true]);
		expect(log.updates).toHaveLength(1);
		expect(storage.entries()).toEqual([...log.updates]);
	});
});
