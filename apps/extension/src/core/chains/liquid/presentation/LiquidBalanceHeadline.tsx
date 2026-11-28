import { formatUnits, groupThousands } from "@/helpers/formatters";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";

/** The popup's content width, and Satoshi's average glyph width in em for the number and symbol. */
const CONTENT_WIDTH_PX = 327;
const AMOUNT_GLYPH_EM = 0.6;
const SYMBOL_GLYPH_EM = 0.55;
const SYMBOL_SIZE_PX = 20;
const GAP_PX = 8;

export function LiquidBalanceHeadline({
	maxSize = 56,
	native,
	withSymbol = true,
}: {
	maxSize?: number;
	withSymbol?: boolean;
	native: { amount: bigint; decimals: number; symbol: string };
}) {
	const hidden = useHiddenAmounts((state) => state.hidden);
	const amount = hidden
		? HIDDEN_AMOUNT
		: groupThousands(formatUnits(native.amount, native.decimals));
	const symbolWidth = withSymbol
		? native.symbol.length * SYMBOL_SIZE_PX * SYMBOL_GLYPH_EM + GAP_PX
		: 0;
	const fontSize = Math.min(
		maxSize,
		Math.floor((CONTENT_WIDTH_PX - symbolWidth) / (AMOUNT_GLYPH_EM * amount.length)),
	);

	return (
		<p className="flex items-baseline justify-center gap-2 leading-[1.34] whitespace-nowrap">
			<span className="font-bold" style={{ fontSize }}>
				{amount}
			</span>
			{withSymbol && (
				<span className="text-muted-foreground shrink-0 text-xl font-medium">{native.symbol}</span>
			)}
		</p>
	);
}
