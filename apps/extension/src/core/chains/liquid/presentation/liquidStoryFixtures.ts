import type {
	PortfolioViewActivity,
	PortfolioViewActivityFeed,
} from "@/core/chains/application/PortfolioView";
import { truncateMiddle } from "@/helpers/formatters";
import { MOCK_ACTIVITY, MOCK_LBTC_ID } from "@/mocks/world";
import { toPortfolioViewActivity } from "@/routes/App/pages/Home/pages/Asset/useActivity";

/** World activity as the L-BTC page shows each entry. */
export const lbtcActivity: PortfolioViewActivity[] = MOCK_ACTIVITY.filter(({ changes }) =>
	changes.some(({ rawAssetId }) => rawAssetId === MOCK_LBTC_ID),
).map((entry) => toPortfolioViewActivity(entry, MOCK_LBTC_ID));

const pick = (match: (item: PortfolioViewActivity) => boolean) => lbtcActivity.findLast(match)!;

export const pendingSent = pick(({ pq, status }) => pq && status === "pending");
export const confirmedSent = pick(
	({ direction, status }) => direction === "sent" && status === "confirmed",
);
export const confirmedReceived = pick(({ direction }) => direction === "received");

function hexId(seed: number): string {
	let out = "";
	let state = (seed * 2_654_435_761 + 1) >>> 0;

	for (let i = 0; i < 64; i++) {
		state = (state * 1_664_525 + 1_013_904_223) >>> 0;
		out += (state & 0xf).toString(16);
	}

	return out;
}

const LONG_LIST_BASE_MS = new Date("2026-07-08T00:00:00Z").getTime();

function descendingDate(i: number): string {
	return new Date(LONG_LIST_BASE_MS - i * 86_400_000).toLocaleDateString("en-US", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

export function makeLongItems(count: number, start = 0): PortfolioViewActivity[] {
	return Array.from({ length: count }, (_, offset): PortfolioViewActivity => {
		const index = start + offset;
		const isSent = index % 2 === 0;
		const id = hexId(index + 1);

		return {
			amount: BigInt((index + 1) * 100_000),
			counterparty: truncateMiddle(id),
			date: descendingDate(index),
			direction: isSent ? "sent" : "received",
			fee: isSent ? 258n : 191n,
			id,
			pq: false,
			status: "confirmed",
			timestamp: LONG_LIST_BASE_MS - index * 86_400_000,
		};
	});
}

export function feed(
	items: PortfolioViewActivity[],
	overrides?: Partial<PortfolioViewActivityFeed>,
): PortfolioViewActivityFeed {
	return {
		error: false,
		hasMore: false,
		isLoading: false,
		isLoadingMore: false,
		items,
		onLoadMore: () => {},
		...overrides,
	};
}
