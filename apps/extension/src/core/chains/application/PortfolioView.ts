export type PortfolioViewAsset = {
	amount: bigint;
	decimals: number;
	id: string;
	metadata: unknown;
	name: string;
	symbol: string;
};

export type PortfolioViewActivity = {
	amount: bigint;
	counterparty: string;
	date: string;
	direction: "from PQ" | "received" | "sent" | "to PQ";
	fee: bigint | null;
	id: string;
	pq: boolean;
	status: "pending" | "confirmed";
	timestamp: number | null;
};

export type PortfolioViewActivityFeed = {
	error: boolean;
	hasMore: boolean;
	isLoading: boolean;
	isLoadingMore: boolean;
	items: PortfolioViewActivity[];
	onLoadMore: () => void;
};
