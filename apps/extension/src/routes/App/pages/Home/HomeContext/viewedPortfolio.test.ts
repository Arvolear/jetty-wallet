import { describe, expect, test } from "bun:test";

import { MOCK_LBTC_ID, MOCK_PORTFOLIO, MOCK_USDT } from "@/mocks/world";

import { viewedPortfolio } from "./viewedPortfolio";

const PQ_SATS = MOCK_PORTFOLIO.pqHoldings[MOCK_LBTC_ID]!;

describe("viewedPortfolio", () => {
	test("PQ shows only what the PQ address holds and drops tokens it holds none of", () => {
		const { native, tokens } = viewedPortfolio(MOCK_PORTFOLIO, "pq");

		expect(native?.amount).toBe(PQ_SATS);
		expect(tokens.map(({ id }) => id)).toEqual([MOCK_LBTC_ID]);
	});

	test("Regular shows the totals less the PQ coins", () => {
		const { native, tokens } = viewedPortfolio(MOCK_PORTFOLIO, "regular");

		expect(native?.amount).toBe(MOCK_PORTFOLIO.native!.amount - PQ_SATS);
		expect(tokens.find(({ id }) => id === MOCK_USDT.id)?.amount).toBe(MOCK_USDT.amount);
	});

	test("an account without PQ coins shows the totals in any view", () => {
		const { native } = viewedPortfolio({ ...MOCK_PORTFOLIO, pqHoldings: {} }, "pq");

		expect(native?.amount).toBe(MOCK_PORTFOLIO.native!.amount);
	});
});
