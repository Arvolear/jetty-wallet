import { describe, expect, test } from "bun:test";

import { mergeActivity, readPqWallet } from "./readPqWallet";

const PQ = {
	address: "ert1pqq",
	publicKey: "00".repeat(48),
	scriptPubKey: "51206658ea2f99156197efe8b50b408c213d3b95cd8779cb37316a87b9c4a7dba4f4",
};
const OTHER = "0014" + "11".repeat(20);
const ASSET = "aa".repeat(32);

describe("readPqWallet", () => {
	const funding = transaction(
		"01".repeat(32),
		[["00".repeat(32), 0]],
		[
			[PQ.scriptPubKey, 1_000n],
			[OTHER, 500n],
		],
	);
	const spending = transaction(
		"02".repeat(32),
		[[funding.txid, 0]],
		[
			[PQ.scriptPubKey, 300n],
			[OTHER, 650n],
			["", 50n],
		],
	);
	const wallet = readPqWallet(PQ, [
		{ height: 10, hex: funding.hex, timestamp: 100, txid: funding.txid },
		{ height: null, hex: spending.hex, timestamp: null, txid: spending.txid },
	]);

	test("only unspent outputs to the PQ script are coins", () => {
		expect(wallet.utxos).toMatchObject([
			{ amountSats: "300", height: null, lock: "pq", txid: spending.txid, vout: 0 },
		]);
	});

	test("activity nets what each transaction paid to and spent from the PQ script", () => {
		expect(wallet.activity).toEqual([
			{
				changes: [{ amountSats: "1000", rawAssetId: ASSET }],
				feeSats: "0",
				pq: true,
				timestamp: 100,
				txid: funding.txid,
			},
			{
				changes: [{ amountSats: "-700", rawAssetId: ASSET }],
				feeSats: "50",
				pq: true,
				timestamp: null,
				txid: spending.txid,
			},
		]);
	});
});

describe("mergeActivity", () => {
	test("a transaction seen by the descriptor and the PQ script sums the changes, is PQ, and moves what the PQ address got", () => {
		const entry = (amountSats: string, timestamp: number | null, txid: string, pq: boolean) => ({
			changes: [{ amountSats, rawAssetId: ASSET }],
			feeSats: "50",
			pq,
			timestamp,
			txid,
		});

		expect(
			mergeActivity(
				[entry("-1000", 5, "a", false), entry("200", 1, "b", false)],
				[entry("950", 5, "a", true), entry("300", null, "c", true)],
				null,
			),
		).toEqual([
			entry("300", null, "c", true),
			{
				...entry("-50", 5, "a", true),
				move: { amounts: [{ amountSats: "950", rawAssetId: ASSET }], to: "pq" },
			},
			entry("200", 1, "b", false),
		]);
	});
});

function transaction(
	txid: string,
	inputs: [string, number][],
	outputs: [string, bigint][],
): { hex: string; txid: string } {
	const hex = [
		"02000000",
		"00",
		byte(inputs.length),
		...inputs.map(([previous, vout]) => `${reversed(previous)}${byte(vout)}00000000ffffffff`),
		byte(outputs.length),
		...outputs.map(
			([script, value]) =>
				`01${reversed(ASSET)}01${value.toString(16).padStart(16, "0")}00${byte(script.length / 2)}${script}`,
		),
		"00000000",
	].join("");

	return { hex, txid };
}

function byte(value: number): string {
	return value.toString(16).padStart(2, "0");
}

function reversed(hex: string): string {
	return hex.match(/../gu)?.toReversed().join("") ?? "";
}
