import { describe, expect, test } from "bun:test";

import { MOCK_LBTC_ID } from "@/mocks/world";

import { toPortfolioViewActivity } from "./portfolioViewActivity";

const MOVE = {
	changes: [{ amountSats: "-300", rawAssetId: MOCK_LBTC_ID }],
	feeSats: "300",
	move: { amounts: [{ amountSats: "18000000", rawAssetId: MOCK_LBTC_ID }], to: "pq" as const },
	pq: true,
	timestamp: 1,
	txid: "c5".repeat(32),
};

describe("toPortfolioViewActivity", () => {
	test("a move shows the moved amount", () => {
		expect(toPortfolioViewActivity(MOVE, MOCK_LBTC_ID)).toMatchObject({
			amount: 18_000_000n,
			direction: "to PQ",
		});
	});

	test("a dapp action that also moved coins shows its own change", () => {
		const action = { ...MOVE, label: { action: "Settle", origin: "https://dex.example.org" } };

		expect(toPortfolioViewActivity(action, MOCK_LBTC_ID)).toMatchObject({
			amount: 300n,
			direction: "sent",
		});
	});
});
