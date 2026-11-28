import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { PageHeader } from "@/common/Page";
import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { SHEET_BODY } from "@/core/chains/liquid/presentation/TransactionSheet";
import { chainGroupUis } from "@/routes/App/chainGroupUis";
import { UiDrawer, UiDrawerContent, UiDrawerHeader, UiDrawerTitle } from "@/ui/UiDrawer";

export function AssetHeader({ chain, token }: { chain: ChainRecord; token: PortfolioViewAsset }) {
	const [aboutOpen, setAboutOpen] = useState(false);
	const AssetAbout = chainGroupUis[chain.chainGroupId]?.AssetAbout;

	return (
		<PageHeader
			back={{ label: "Back", to: "/app" }}
			title={
				<>
					<div className="bg-secondary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium">
						{token.symbol.charAt(0)}
					</div>
					<h1 className="truncate text-lg font-medium">{token.name}</h1>
				</>
			}
			aside={
				AssetAbout && (
					<>
						<button
							aria-label="Asset details"
							className="bg-card hover:bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full transition-colors"
							onClick={() => setAboutOpen(true)}
							type="button"
						>
							<HugeiconsIcon icon={InformationCircleIcon} size={18} />
						</button>
						<UiDrawer onOpenChange={setAboutOpen} open={aboutOpen}>
							<UiDrawerContent className="max-h-[85vh]">
								<div className={SHEET_BODY}>
									<UiDrawerHeader className="p-0">
										<UiDrawerTitle className="text-xl">{token.name}</UiDrawerTitle>
									</UiDrawerHeader>
									<AssetAbout chain={chain} token={token} />
								</div>
							</UiDrawerContent>
						</UiDrawer>
					</>
				)
			}
		/>
	);
}
