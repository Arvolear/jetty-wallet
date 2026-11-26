import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { formatUnits, groupThousands } from "@/helpers/formatters";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";
import { LIST_AMOUNT, LIST_GLYPH, LIST_SUBTITLE, LIST_TITLE } from "@/theme/surfaces";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";

export function LiquidTokenRow({ token }: { token: PortfolioViewAsset }) {
	const metadata = token.metadata as LiquidAssetMetadata;
	const hidden = useHiddenAmounts((state) => state.hidden);

	return (
		<>
			<div data-native={metadata.isNative} className={LIST_GLYPH}>
				{token.symbol.charAt(0)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<p className={LIST_TITLE}>{token.symbol}</p>
				<p className={LIST_SUBTITLE}>
					{metadata.verified || metadata.isNative ? token.name : `${token.name}, raw units`}
				</p>
			</div>
			<p className={LIST_AMOUNT}>
				{hidden ? HIDDEN_AMOUNT : groupThousands(formatUnits(token.amount, token.decimals))}
			</p>
		</>
	);
}
