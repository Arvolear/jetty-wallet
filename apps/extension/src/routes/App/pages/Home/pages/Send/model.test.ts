import { describe, expect, test } from "bun:test";

import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";

import { toSendableAssets } from "./model";

const token = (id: string, amount: bigint): PortfolioViewAsset => ({
	amount,
	decimals: 8,
	id,
	metadata: {},
	name: id,
	symbol: id,
});

const TOKENS = [token("a", 100n), token("b", 40n), token("c", 7n)];
const PQ_HOLDINGS = { a: 30n, b: 40n };

describe("toSendableAssets", () => {
	test("lists regular entries, then PQ entries, each counting only its own coins", () => {
		expect(toSendableAssets(TOKENS, PQ_HOLDINGS).map((asset) => [asset.key, asset.amount])).toEqual(
			[
				["descriptor:a", 70n],
				["descriptor:c", 7n],
				["pq:a", 30n],
				["pq:b", 40n],
			],
		);
	});
});
