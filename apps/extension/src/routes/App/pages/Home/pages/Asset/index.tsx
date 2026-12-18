import { Navigate } from "@tanstack/react-router";

import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { chainGroupUis } from "@/routes/App/chainGroupUis";
import { useCoinView } from "@/store/coinView";
import { UiScrollArea } from "@/ui/UiScrollArea";

import { QuickActions } from "../../components/QuickActions";
import { useHome } from "../../HomeContext";
import { hasPqCoins, viewedAmount } from "../../HomeContext/viewedPortfolio";
import { AssetHeader } from "./components/AssetHeader";
import { Route } from "./route";
import { useActivity } from "./useActivity";

export function AssetPage() {
	const { assetId } = Route.useParams();
	const { accountGroup, chain, portfolio } = useHome();
	const view = useCoinView((state) => state.view);
	const token = portfolio.tokens.find((candidate) => candidate.id === assetId);

	if (!token) return <Navigate replace to="/app" />;

	return (
		<AssetContent
			accountGroupId={accountGroup.id}
			chain={chain}
			isSyncing={portfolio.isSyncing}
			token={{ ...token, amount: viewedAmount(portfolio, token.id, token.amount, view) }}
			withCoinViews={hasPqCoins(portfolio)}
		/>
	);
}

function AssetContent({
	accountGroupId,
	chain,
	isSyncing,
	token,
	withCoinViews,
}: {
	accountGroupId: string;
	chain: ChainRecord;
	isSyncing: boolean;
	token: PortfolioViewAsset;
	withCoinViews: boolean;
}) {
	const activity = useActivity(token, { accountGroupId, chainId: chain.id, isSyncing });
	const AssetView = chainGroupUis[chain.chainGroupId]?.AssetView;

	return (
		<div className="flex size-full min-h-0 flex-col">
			<AssetHeader chain={chain} token={token} />
			<UiScrollArea className="min-h-0 flex-1">
				<div className="flex flex-col gap-6 px-6 pt-4 pb-6">
					{AssetView ? (
						<AssetView
							actions={<QuickActions assetId={token.id} />}
							activity={activity}
							withCoinViews={withCoinViews}
							chain={chain}
							token={token}
						/>
					) : null}
				</div>
			</UiScrollArea>
		</div>
	);
}
