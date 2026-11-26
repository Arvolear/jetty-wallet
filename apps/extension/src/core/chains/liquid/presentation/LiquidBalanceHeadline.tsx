import { formatUnits, groupThousands } from "@/helpers/formatters";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";

/** Width left for the number beside the symbol, and Satoshi Bold's average glyph width in em. */
const AMOUNT_WIDTH_PX = 263;
const GLYPH_EM = 0.6;

export function LiquidBalanceHeadline({
	native,
}: {
	native: { amount: bigint; decimals: number; symbol: string };
}) {
	const hidden = useHiddenAmounts((state) => state.hidden);
	const amount = hidden
		? HIDDEN_AMOUNT
		: groupThousands(formatUnits(native.amount, native.decimals));
	const fontSize = Math.min(64, Math.floor(AMOUNT_WIDTH_PX / (GLYPH_EM * amount.length)));

	return (
		<p className="flex items-baseline justify-center gap-2 leading-[1.34] whitespace-nowrap">
			<span className="font-bold" style={{ fontSize }}>
				{amount}
			</span>
			<span className="text-muted-foreground shrink-0 text-xl font-medium">{native.symbol}</span>
		</p>
	);
}
