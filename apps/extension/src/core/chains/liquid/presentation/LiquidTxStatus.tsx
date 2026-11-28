import type { PortfolioViewActivity } from "@/core/chains/application/PortfolioView";
import { cn } from "@/theme/utils";

/** The small tinted pill that names a transaction's state. */
export const STATUS_PILL =
	"inline-flex items-center gap-1.5 rounded-full px-2 pt-1 pb-[5px] text-xs leading-none font-bold whitespace-nowrap";

export function LiquidTxStatusBadge({ status }: { status: PortfolioViewActivity["status"] }) {
	if (status === "pending") {
		return (
			<span className={cn(STATUS_PILL, "bg-amber-400/20 text-amber-400")}>
				<span className="size-1.5 animate-pulse rounded-full bg-current" />
				Pending
			</span>
		);
	}

	return <span className={cn(STATUS_PILL, "bg-jetty-green/20 text-jetty-green")}>Confirmed</span>;
}
