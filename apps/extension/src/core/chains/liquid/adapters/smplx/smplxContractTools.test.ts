import { expect, test } from "bun:test";

import { Refusal, type TransactionDraft } from "@jetty/tx-manifest";

import type { loadSmplxWasm } from "./loadSmplxWasm";
import { smplxContractTools } from "./smplxContractTools";

const ASSET = "144c654344aa716d6f3abcc1ca90e5641e4e2a7f633bc09fe3baf64585819a49";
const OUTPUT = {
	asset: ASSET,
	blinded: true,
	decidedBy: "lone-output",
	id: "paid",
	pays: "address",
	sats: 50_000n,
	scriptPubKeyHex: `0014${"33".repeat(20)}`,
} as const;

function draft(confidential: boolean): TransactionDraft {
	return {
		action: "Pay",
		inputOrder: [
			{
				asset: ASSET,
				source: "wallet",
				utxo: { amount: "100000", confidential, txOut: "00", txid: "c".repeat(64), vout: 0 },
			},
		],
		issuances: [],
		outputs: [OUTPUT],
	} as TransactionDraft;
}

test("refuses a lone blinded output beside only explicit inputs, before building the transaction", async () => {
	const tools = await smplxContractTools((async () => ({
		elements: {},
	})) as unknown as typeof loadSmplxWasm)("liquidtestnet");

	expect(() => tools.estimateFee(draft(false), 100, "0/0")).toThrow(Refusal);
	expect(() => tools.estimateFee(draft(true), 100, "0/0")).not.toThrow(Refusal);
});
