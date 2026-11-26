import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { formatUnits, groupThousands } from "@/helpers/formatters";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";

export function LiquidTokenRow({ token }: { token: PortfolioViewAsset }) {
	const metadata = token.metadata as LiquidAssetMetadata;
	const hidden = useHiddenAmounts((state) => state.hidden);

	return (
		<>
			<div
				data-native={metadata.isNative}
				className="bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-medium"
			>
				{token.symbol.charAt(0)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<p className="text-base leading-[22px] font-medium">{token.symbol}</p>
				<p className="truncate text-[13px] leading-[18px] opacity-40">
					{metadata.verified || metadata.isNative ? token.name : `${token.name}, raw units`}
				</p>
			</div>
			<p className="shrink-0 text-right text-lg leading-6 font-medium whitespace-nowrap">
				{hidden ? HIDDEN_AMOUNT : groupThousands(formatUnits(token.amount, token.decimals))}
			</p>
		</>
	);
}
