import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { formatAmount } from "@/helpers/formatters";
import { AssetAvatar } from "@/routes/App/components/AssetAvatar";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";
import { LIST_AMOUNT, LIST_SUBTITLE, LIST_TITLE } from "@/theme/surfaces";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";

export function LiquidTokenRow({ token }: { token: PortfolioViewAsset }) {
	const metadata = token.metadata as LiquidAssetMetadata;
	const hidden = useHiddenAmounts((state) => state.hidden);

	return (
		<>
			<AssetAvatar id={token.id} symbol={token.symbol} />
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<p className={LIST_TITLE}>{token.symbol}</p>
				<p className={LIST_SUBTITLE}>
					{metadata.verified || metadata.isNative ? token.name : `${token.name}, raw units`}
				</p>
			</div>
			<p className={LIST_AMOUNT}>
				{hidden ? HIDDEN_AMOUNT : formatAmount(token.amount, token.decimals)}
			</p>
		</>
	);
}

export function isUnknownLiquidToken(token: PortfolioViewAsset): boolean {
	const { isNative, verified } = token.metadata as LiquidAssetMetadata;

	return !isNative && !verified;
}
