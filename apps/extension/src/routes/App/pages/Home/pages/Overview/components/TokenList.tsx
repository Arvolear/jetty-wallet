import { Coins01Icon } from "@hugeicons/core-free-icons";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { EmptyState } from "@/common/EmptyState";
import { usePendingTransfers } from "@/core/accounts/application/pending-transfers/usePendingTransfers";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { chainGroupUis } from "@/routes/App/chainGroupUis";
import { useHome } from "@/routes/App/pages/Home/HomeContext";
import { LIST_CARD, SECTION_LABEL } from "@/theme/surfaces";

export function TokenList({ tokens }: { tokens: PortfolioViewAsset[] }) {
	const { accountGroup, chain } = useHome();
	const groupUi = chainGroupUis[chain.chainGroupId];
	const TokenRow = groupUi?.TokenRow;
	const [showUnknown, setShowUnknown] = useState(false);
	const known = tokens.filter((token) => !groupUi?.isUnknownToken(token));
	const unknownCount = tokens.length - known.length;
	const shown = showUnknown ? tokens : known;

	const pending = usePendingTransfers(accountGroup.id, chain.id);
	const pendingAssetIds = useMemo(
		() => new Set(pending.entries.map((entry) => entry.rawAssetId)),
		[pending.entries],
	);

	return (
		<div className="flex flex-col gap-2">
			<p className={SECTION_LABEL}>Tokens</p>
			{tokens.length === 0 || !TokenRow ? (
				<EmptyState
					icon={Coins01Icon}
					note="Tokens you receive on this network show here."
					title="No tokens yet"
				/>
			) : (
				<div className="flex flex-col gap-1">
					{shown.map((token) => (
						<Link
							key={token.id}
							to="/app/asset/$assetId"
							params={{ assetId: token.id }}
							className={LIST_CARD}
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
					{unknownCount > 0 ? (
						<button
							type="button"
							className="self-center px-3 py-2 text-[13px] opacity-50 transition-opacity hover:opacity-100"
							onClick={() => setShowUnknown((current) => !current)}
						>
							{showUnknown ? "Hide unknown assets" : `Show unknown assets (${unknownCount})`}
						</button>
					) : null}
				</div>
			)}
		</div>
	);
}
