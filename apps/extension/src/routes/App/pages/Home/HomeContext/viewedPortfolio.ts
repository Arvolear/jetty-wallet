import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import type { CoinView } from "@/store/coinView";

import type { Portfolio } from "./hooks/usePortfolio";

export function hasPqCoins(portfolio: Pick<Portfolio, "pqHoldings">): boolean {
	return Object.values(portfolio.pqHoldings).some((sats) => sats > 0n);
}

export function viewedAmount(
	portfolio: Pick<Portfolio, "pqHoldings">,
	id: string,
	total: bigint,
	view: CoinView,
): bigint {
	if (view === "all" || !hasPqCoins(portfolio)) return total;

	const pq = portfolio.pqHoldings[id] ?? 0n;

	return view === "pq" ? pq : total - pq;
}

export function viewedPortfolio(
	portfolio: Portfolio,
	view: CoinView,
): { native: Portfolio["native"]; tokens: PortfolioViewAsset[] } {
	const { native } = portfolio;

	return {
		native: native && {
			...native,
			amount: viewedAmount(portfolio, native.id, native.amount, view),
		},
		tokens: portfolio.tokens
			.map((token) => ({
				...token,
				amount: viewedAmount(portfolio, token.id, token.amount, view),
			}))
			.filter((token) => token.amount > 0n || token.id === native?.id),
	};
}
