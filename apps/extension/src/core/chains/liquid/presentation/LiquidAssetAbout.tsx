import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { cn } from "@/theme/utils.ts";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";
import { liquidExplorerAssetUrl } from "./liquidExplorerAssetUrl";
import { UNLISTED_ASSET_NOTE } from "./LiquidTxDetailSheet";
import { STATUS_PILL } from "./LiquidTxStatus";
import { SheetCopy, SheetLink, SheetRows } from "./TransactionSheet";

export function LiquidAssetAbout({
	chain,
	token,
}: {
	chain: ChainRecord;
	token: PortfolioViewAsset;
}) {
	const metadata = token.metadata as LiquidAssetMetadata;
	const explorerUrl = liquidExplorerAssetUrl(chain, token.id);

	return (
		<>
			<SheetRows
				rows={[
					{
						label: "Registry",
						value: metadata.verified ? (
							<span className={cn(STATUS_PILL, "bg-jetty-green/20 text-jetty-green")}>
								In registry
							</span>
						) : (
							<span className={cn(STATUS_PILL, "bg-jetty-paper/10 text-muted-foreground")}>
								Unverified
							</span>
						),
					},
					...(metadata.issuerDomain ? [{ label: "Issuer", value: metadata.issuerDomain }] : []),
					{ label: "Decimals", value: metadata.verified ? token.decimals : "Unknown" },
				]}
			/>

			<SheetCopy
				label="Asset ID"
				note={metadata.verified ? undefined : UNLISTED_ASSET_NOTE}
				value={token.id}
			/>

			{explorerUrl ? <SheetLink href={explorerUrl}>View asset on explorer</SheetLink> : null}
		</>
	);
}
