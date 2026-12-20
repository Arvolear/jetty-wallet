import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

import { lwk } from "../lwkWasmForTests";
import { WalletLog } from "./WalletLog";

const FIXTURES = new URL(
	"../../../../../../../../../lwk/lwk_wasm/test_data/update_with_mnemonic/",
	import.meta.url,
);

const TIMING = { freshMs: 0, limitMs: 1_000, staleMs: 0, tooSlow: () => new Error("too slow") };

const fixture = async (name: string) => (await readFile(new URL(name, FIXTURES), "utf8")).trim();

async function fixtureWallet(maxUpdates: number) {
	const network = lwk.Network.testnet();
	const descriptor = new lwk.WolletDescriptor(await fixture("descriptor.txt"));
	const update = await fixture("update_serialized_encrypted.txt");
	const emptyWollet = () => new lwk.Wollet(network, descriptor);

	return {
		emptyWollet,
		log: new WalletLog(emptyWollet, { maxUpdates, timing: TIMING }),
		update: () => lwk.Update.deserializeDecryptedBase64(update, descriptor),
	};
}

describe("WalletLog", () => {
	test("replaying the updates onto an empty wallet gives the same wallet state", async () => {
		const { emptyWollet, log, update } = await fixtureWallet(50);

		await log.sync(async () => update());

		const replayed = emptyWollet();
		const empty = replayed.status();

		WalletLog.replay(lwk, log.updates, replayed);

		expect(replayed.status()).not.toBe(empty);
		expect(replayed.status()).toBe(log.wollet.status());
		expect(replayed.transactions().length).toBe(log.wollet.transactions().length);
	});

	test("a full log is rebuilt from one scan of an empty wallet", async () => {
		const { emptyWollet, log, update } = await fixtureWallet(1);
		const scanned: boolean[] = [];
		const scan = async (wollet: ReturnType<typeof emptyWollet>) => {
			scanned.push(wollet.neverScanned());

			return update();
		};

		await log.sync(scan);
		const status = log.wollet.status();
		await log.sync(scan);

		expect(scanned).toEqual([true, true]);
		expect(log.updates).toHaveLength(1);
		expect(log.wollet.status()).toBe(status);
	});
});
