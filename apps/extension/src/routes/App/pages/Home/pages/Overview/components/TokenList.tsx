import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { usePendingTransfers } from "@/core/accounts/application/pending-transfers/usePendingTransfers";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { chainGroupUis } from "@/routes/App/chainGroupUis";
import { useHome } from "@/routes/App/pages/Home/HomeContext";

export function TokenList({ tokens }: { tokens: PortfolioViewAsset[] }) {
	const { accountGroup, chain } = useHome();
	const TokenRow = chainGroupUis[chain.chainGroupId]?.TokenRow;

	const pending = usePendingTransfers(accountGroup.id, chain.id);
	const pendingAssetIds = useMemo(
		() => new Set(pending.entries.map((entry) => entry.rawAssetId)),
		[pending.entries],
	);

	return (
		<div className="flex flex-col gap-2">
			<p className="px-4 py-0.5 text-[13px] uppercase opacity-50">Tokens</p>
			{tokens.length === 0 || !TokenRow ? (
				<p className="text-muted-foreground px-1 py-6 text-center text-sm">No tokens yet.</p>
			) : (
				<div className="flex flex-col gap-1">
					{tokens.map((token) => (
						<Link
							key={token.id}
							to="/app/asset/$assetId"
							params={{ assetId: token.id }}
							className="bg-background/50 hover:bg-accent relative flex items-center gap-3 rounded-2xl border py-3 pr-4 pl-3 transition-colors"
						>
							{pendingAssetIds.has(token.id) ? (
								<>
									<span
										aria-hidden
										className="ring-background pointer-events-none absolute top-3 left-11 size-2.5 animate-pulse rounded-full bg-amber-500 ring-2"
										title="Pending transaction"
									/>
									<span className="sr-only">Pending transaction</span>
								</>
							) : null}
							<TokenRow token={token} />
						</Link>
					))}
				</div>
			)}
		</div>
	);
}
