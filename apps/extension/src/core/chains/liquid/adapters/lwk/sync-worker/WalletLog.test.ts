import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

import { lwk } from "../lwkWasmForTests";
import { WalletLog } from "./WalletLog";

const FIXTURES = new URL(
	"../../../../../../../../../lwk/lwk_wasm/test_data/update_with_mnemonic/",
	import.meta.url,
);

const fixture = async (name: string) => (await readFile(new URL(name, FIXTURES), "utf8")).trim();

describe("WalletLog", () => {
	test("replaying the log onto an empty wallet gives the same wallet state", async () => {
		const network = lwk.Network.testnet();
		const descriptor = new lwk.WolletDescriptor(await fixture("descriptor.txt"));
		const log = new WalletLog(lwk, new lwk.Wollet(network, descriptor));

		log.apply(
			lwk.Update.deserializeDecryptedBase64(
				await fixture("update_serialized_encrypted.txt"),
				descriptor,
			),
		);

		const replayed = new lwk.Wollet(network, descriptor);
		const empty = replayed.status();

		log.replayOnto(replayed);

		expect(replayed.status()).not.toBe(empty);
		expect(replayed.status()).toBe(log.wollet.status());
		expect(replayed.transactions().length).toBe(log.wollet.transactions().length);
	});
});
