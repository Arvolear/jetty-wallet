import { useEffect, useState } from "react";

import { formatTimeAgo } from "@/helpers/formatters";
import { useHome } from "@/routes/App/pages/Home/HomeContext";
import { usePortfolioRefresh } from "@/routes/App/pages/Home/HomeContext/hooks/usePortfolioRefresh";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";

import refreshIcon from "../../../assets/refresh.svg";

const FRESHNESS_TICK_MS = 30_000;

export function PortfolioRefresh() {
	const { accountGroup, chain, portfolio } = useHome();
	const { isRefreshing, refresh } = usePortfolioRefresh({
		accountGroupId: accountGroup.id,
		chainId: chain.id,
	});
	const [now, setNow] = useState(() => Date.now());
	const busy = isRefreshing || portfolio.isSyncing;

	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), FRESHNESS_TICK_MS);

		return () => clearInterval(id);
	}, []);

	return (
		<div className="text-muted-foreground flex items-center justify-center gap-2 text-sm opacity-70">
			{portfolio.syncedAt !== null ? (
				<span>{busy ? "Syncing…" : `Updated ${formatTimeAgo(portfolio.syncedAt, now)}`}</span>
			) : null}
			<UiButton
				type="button"
				variant="ghost"
				size="icon-xs"
				className="size-4 rounded-full"
				aria-label="Refresh balances"
				disabled={busy}
				onClick={() => {
					if (!busy) refresh();
				}}
			>
				<img alt="" className={cn("size-4", busy && "animate-spin")} src={refreshIcon} />
			</UiButton>
		</div>
	);
}
