import { useCoinView } from "@/store/coinView";
import { UiScrollArea } from "@/ui/UiScrollArea";

import { QuickActions } from "../../components/QuickActions";
import { useHome } from "../../HomeContext";
import { hasPqCoins, viewedPortfolio } from "../../HomeContext/viewedPortfolio";
import { useAccountActivity } from "../Activity/useAccountActivity";
import { BalanceSummary } from "./components/BalanceSummary";
import { HomeHeader } from "./components/HomeHeader";
import { PortfolioRefresh } from "./components/PortfolioRefresh";
import { TokenList } from "./components/TokenList";

export function OverviewPage() {
	const { accountGroup, chain, portfolio } = useHome();
	const view = useCoinView((state) => state.view);
	const viewed = viewedPortfolio(portfolio, view);
	const activity = useAccountActivity({
		accountGroupId: accountGroup.id,
		chainId: chain.id,
		isSyncing: portfolio.isSyncing,
	});

	return (
		<div className="relative flex size-full flex-col overflow-hidden">
			<HomeHeader />
			<UiScrollArea className="relative min-h-0 flex-1">
				<div className="flex flex-col gap-6 px-6 pt-[23px] pb-[calc(var(--bar-space,0px)+24px)]">
					<div className="flex flex-col items-center gap-3">
						<BalanceSummary
							error={portfolio.error}
							isSyncing={portfolio.isSyncing}
							native={viewed.native}
							withCoinViews={hasPqCoins(portfolio)}
						/>
						<PortfolioRefresh />
					</div>
					<div className="flex flex-col gap-6">
						<QuickActions waiting={activity.held.length + activity.pending.length} />
						<TokenList tokens={viewed.tokens} />
					</div>
				</div>
			</UiScrollArea>
		</div>
	);
}
