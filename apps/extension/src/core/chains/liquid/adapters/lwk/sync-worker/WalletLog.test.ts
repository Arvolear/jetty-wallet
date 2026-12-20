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

describe("WalletLog", () => {
	test("replaying the updates onto an empty wallet gives the same wallet state", async () => {
		const network = lwk.Network.testnet();
		const descriptor = new lwk.WolletDescriptor(await fixture("descriptor.txt"));
		const log = new WalletLog(new lwk.Wollet(network, descriptor), TIMING);
		const update = await fixture("update_serialized_encrypted.txt");

		await log.sync(async () => lwk.Update.deserializeDecryptedBase64(update, descriptor));

		const replayed = new lwk.Wollet(network, descriptor);
		const empty = replayed.status();

		WalletLog.replay(lwk, log.updates, replayed);

		expect(replayed.status()).not.toBe(empty);
		expect(replayed.status()).toBe(log.wollet.status());
		expect(replayed.transactions().length).toBe(log.wollet.transactions().length);
	});
});
