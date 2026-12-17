import type { SendSource } from "@/core/accounts/application/accounts-rpc/model/types";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";

export type SendableAsset = {
	amount: bigint;
	decimals: number;
	from: SendSource;
	isNative: boolean;
	/** Unique across sources, as one asset can be listed once per source. */
	key: string;
	name: string;
	rawAssetId: string;
	symbol: string;
};

function isNativeMetadata(metadata: unknown): boolean {
	return (
		typeof metadata === "object" &&
		metadata !== null &&
		"isNative" in metadata &&
		(metadata as { isNative?: unknown }).isNative === true
	);
}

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

function sourceAssets(
	tokens: PortfolioViewAsset[],
	pqHoldings: Record<string, bigint>,
	from: SendSource,
): SendableAsset[] {
	return tokens
		.flatMap((token) => {
			const pq = pqHoldings[token.id] ?? 0n;
			const amount = from === "pq" ? pq : token.amount - pq;
			const heldElsewhere = amount === 0n && (from === "pq" || pq > 0n);

			return heldElsewhere ? [] : [{ amount, token }];
		})
		.map(({ amount, token }) => ({
			amount,
			decimals: token.decimals,
			from,
			isNative: isNativeMetadata(token.metadata),
			key: `${from}:${token.id}`,
			name: token.name,
			rawAssetId: token.id,
			symbol: token.symbol,
		}))
		.toSorted((left, right) => Number(right.isNative) - Number(left.isNative));
}
