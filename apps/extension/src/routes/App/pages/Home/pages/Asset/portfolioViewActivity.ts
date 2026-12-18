import type { ActivityEntry } from "@/core/accounts/application/accounts-rpc/model/types";
import type { PortfolioViewActivity } from "@/core/chains/application/PortfolioView";
import { handleTimestamp, parseBaseUnits, truncateMiddle } from "@/helpers/formatters";

export function toPortfolioViewActivity(
	entry: ActivityEntry,
	rawAssetId: string,
): PortfolioViewActivity {
	const change = BigInt(
		entry.changes.find((candidate) => candidate.rawAssetId === rawAssetId)?.amountSats ?? "0",
	);
	const moved = entry.label
		? undefined
		: entry.move?.amounts.find((amount) => amount.rawAssetId === rawAssetId);

	return {
		amount: moved ? BigInt(moved.amountSats) : change < 0n ? -change : change,
		counterparty: truncateMiddle(entry.txid),
		date: entry.timestamp ? handleTimestamp(entry.timestamp).format("MMM D, YYYY") : "Pending",
		direction: moved
			? entry.move?.to === "pq"
				? "to PQ"
				: "from PQ"
			: change < 0n
				? "sent"
				: "received",
		fee: parseBaseUnits(entry.feeSats),
		id: entry.txid,
		pq: entry.pq,
		status: entry.timestamp === null ? "pending" : "confirmed",
		timestamp: entry.timestamp,
	};
}
