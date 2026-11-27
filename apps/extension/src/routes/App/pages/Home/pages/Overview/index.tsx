import { UiScrollArea } from "@/ui/UiScrollArea";

import homeGlow from "../../assets/glow.svg";
import { QuickActions } from "../../components/QuickActions";
import { useHome } from "../../HomeContext";
import { useAccountActivity } from "../Activity/useAccountActivity";
import { BalanceSummary } from "./components/BalanceSummary";
import { HomeHeader } from "./components/HomeHeader";
import { PortfolioRefresh } from "./components/PortfolioRefresh";
import { TokenList } from "./components/TokenList";

export function OverviewPage() {
	const { accountGroup, chain, portfolio } = useHome();
	const activity = useAccountActivity({
		accountGroupId: accountGroup.id,
		chainId: chain.id,
		isSyncing: portfolio.isSyncing,
	});

	return (
		<div className="relative flex size-full flex-col overflow-hidden">
			<div className="pointer-events-none absolute top-10 -left-[103px] flex h-[373px] w-[351px] items-center justify-center">
				<div className="relative h-[351px] w-[373px] rotate-90">
					<img
						alt=""
						className="absolute inset-[-61.49%_-57.95%] block max-w-none"
						src={homeGlow}
					/>
				</div>
			</div>
			<HomeHeader />
			<UiScrollArea className="relative min-h-0 flex-1">
				<div className="flex flex-col gap-6 px-6 pt-[23px] pb-[calc(var(--bar-space,0px)+24px)]">
					<div className="flex flex-col items-center gap-3">
						<BalanceSummary
							error={portfolio.error}
							isSyncing={portfolio.isSyncing}
							native={portfolio.native}
						/>
						<PortfolioRefresh />
					</div>
					<div className="flex flex-col gap-6">
						<QuickActions waiting={activity.held.length + activity.pending.length} />
						<TokenList tokens={portfolio.tokens} />
					</div>
				</div>
			</UiScrollArea>
		</div>
	);
}
