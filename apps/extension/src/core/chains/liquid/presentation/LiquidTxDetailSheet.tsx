import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type {
	PortfolioViewActivity,
	PortfolioViewAsset,
} from "@/core/chains/application/PortfolioView";
import { formatAmount } from "@/helpers/formatters";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";
import { directionLook } from "./activityDirection";
import { liquidExplorerTxUrl } from "./liquidExplorerTxUrl";
import { LiquidTxStatusBadge } from "./LiquidTxStatus";
import { TransactionSheet } from "./TransactionSheet";

const L_BTC_DECIMALS = 8;

export const UNLISTED_ASSET_NOTE = "No verified registry entry. The amount is in raw units.";

export function LiquidTxDetailSheet({
	chain,
	item,
	onClose,
	token,
}: {
	chain: ChainRecord;
	item: PortfolioViewActivity | null;
	onClose: () => void;
	token: PortfolioViewAsset;
}) {
	const listed = (token.metadata as LiquidAssetMetadata).verified;

	return (
		<TransactionSheet
			content={
				item && {
					copies: [
						...(listed ? [] : [{ label: "Asset ID", note: UNLISTED_ASSET_NOTE, value: token.id }]),
						{ label: "Transaction ID", value: item.id },
					],
					explorerUrl: liquidExplorerTxUrl(chain, item.id),
					headline: `${directionLook(item.direction).sign}${formatAmount(item.amount, token.decimals)} ${token.symbol}`,
					icon: directionLook(item.direction).icon,
					pq: item.pq,
					rows: [
						{ label: "Direction", value: <span className="capitalize">{item.direction}</span> },
						{ label: "Status", value: <LiquidTxStatusBadge status={item.status} /> },
						{ label: "Date", value: item.date },
						{
							label: "Network fee",
							value: item.fee === null ? "-" : `${formatAmount(item.fee, L_BTC_DECIMALS)} L-BTC`,
						},
					],
				}
			}
			onClose={onClose}
		/>
	);
}
