import { describe, expect, test } from "bun:test";

import type { ActionRequest } from "../request/request";
import { type Document, Fixture, PUBKEY, refused, reviewed, TXID } from "./reviewForTests";

const p2pk = Fixture.load("p2pk");
const KEYLESS = { explicitOnly: true, key: null };

const pay = (overrides: Partial<ActionRequest> = {}) =>
	p2pk.request("Pay", { params: { amount_sat: 1000, pubkey: PUBKEY }, ...overrides });

const receive = () =>
	p2pk.request("Receive", {
		params: { pubkey: PUBKEY },
		state: { utxos: [{ txid: TXID, utxo_type: "p2pk_output", vout: 0 }] },
	});

describe("a wallet without a key that keeps its outputs explicit", () => {
	test("reviews an action that needs neither", async () => {
		expect((await reviewed(pay(), KEYLESS)).outputs.some((output) => output.blinded)).toBe(false);
	});

	test("refuses an action that asks for a wallet signature", async () => {
		expect((await refused(receive(), KEYLESS)).reject).toBe("no-wallet-key");
	});

	test("refuses an action that fills a parameter from the wallet key", async () => {
		const manifest = p2pk.editedAction("Pay", (action) => {
			((action.params as Document).pubkey as Document).compute = { type: "wallet", wallet: "key" };
		}).manifest;

		const refusal = await refused(pay({ manifest, params: { amount_sat: 1000 } }), KEYLESS);

		expect(refusal.reject).toBe("no-wallet-key");
	});

	test("refuses the change that a lone blinded output would blind", async () => {
		const manifest = p2pk.editedAction("Pay", (action) => {
			(action.outputs as Document[])[0]!.confidential = true;
		}).manifest;

		const refusal = await refused(pay({ manifest }), KEYLESS);

		expect(refusal.reject).toBe("unblindable-wallet-output");
		expect(refusal.reason).toContain("change_out");
	});
});
