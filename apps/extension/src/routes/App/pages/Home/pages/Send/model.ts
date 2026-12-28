import type { KnownAsset, KnownAssets } from "@/common/Confirmation/ShownAsset";
import type { CoinLock } from "@/core/accounts/application/accounts-rpc/model/types";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import type { LiquidAssetMetadata } from "@/core/chains/liquid/domain/LiquidAsset";

export type SendableAsset = {
	amount: bigint;
	decimals: number;
	from: CoinLock;
	isNative: boolean;
	/** Unique across sources, as one asset can be listed once per source. */
	key: string;
	/** Absent while no registry entry proves the ticker and the decimals. */
	known?: KnownAsset;
	name: string;
	rawAssetId: string;
	symbol: string;
};

/** Regular assets first, then PQ ones. Each entry counts only the coins of its source. */
export function toSendableAssets(
	tokens: PortfolioViewAsset[],
	pqHoldings: Record<string, bigint>,
): SendableAsset[] {
	return [
		...sourceAssets(tokens, pqHoldings, "descriptor"),
		...sourceAssets(tokens, pqHoldings, "pq"),
	];
}

export function knownAssets(...assets: SendableAsset[]): KnownAssets {
	return Object.fromEntries(
		assets.flatMap(({ known, rawAssetId }) => (known ? [[rawAssetId, known]] : [])),
	);
}

function sourceAssets(
	tokens: PortfolioViewAsset[],
	pqHoldings: Record<string, bigint>,
	from: CoinLock,
): SendableAsset[] {
	return tokens
		.flatMap((token) => {
			const pq = pqHoldings[token.id] ?? 0n;
			const amount = from === "pq" ? pq : token.amount - pq;
			const heldElsewhere = amount === 0n && (from === "pq" || pq > 0n);

			return heldElsewhere ? [] : [{ amount, token }];
		})
		.map(({ amount, token }) => {
			const { isNative, issuerDomain, verified } = token.metadata as LiquidAssetMetadata;

			return {
				amount,
				decimals: token.decimals,
				from,
				isNative,
				key: `${from}:${token.id}`,
				known: verified
					? { decimals: token.decimals, issuerDomain, ticker: token.symbol }
					: undefined,
				name: token.name,
				rawAssetId: token.id,
				symbol: token.symbol,
			};
		})
		.toSorted((left, right) => Number(right.isNative) - Number(left.isNative));
}
