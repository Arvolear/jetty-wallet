import { formatUnits } from "@/helpers/formatters";
import { HIDDEN_AMOUNT, useHiddenAmounts } from "@/store/amounts";
import { cn } from "@/theme/utils";

function amountSize(amount: string) {
	if (amount.length > 10) return "text-4xl";
	if (amount.length > 6) return "text-5xl";

	return "text-[64px]";
}

export function LiquidBalanceHeadline({
	native,
}: {
	native: { amount: bigint; decimals: number; symbol: string };
}) {
	const hidden = useHiddenAmounts((state) => state.hidden);
	const amount = hidden ? HIDDEN_AMOUNT : formatUnits(native.amount, native.decimals);

	return (
		<p className="flex items-baseline justify-center gap-2 leading-[1.34]">
			<span className={cn("font-bold", amountSize(amount))}>{amount}</span>
			<span className="text-muted-foreground text-xl font-medium">{native.symbol}</span>
		</p>
	);
}
