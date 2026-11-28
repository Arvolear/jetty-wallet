import {
	Alert02Icon,
	ArrowDownLeft01Icon,
	ArrowUpRight01Icon,
	CheckmarkCircle02Icon,
	Clock01Icon,
	Copy01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useVirtualizer } from "@tanstack/react-virtual";
import dayjs from "dayjs";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import { EmptyState } from "@/common/EmptyState";
import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type {
	PortfolioViewActivity,
	PortfolioViewActivityFeed,
	PortfolioViewAsset,
} from "@/core/chains/application/PortfolioView";
import { formatUnits, groupThousands, handleTimestamp } from "@/helpers/formatters";
import {
	LIST_AMOUNT,
	LIST_CARD,
	LIST_GLYPH,
	LIST_SUBTITLE,
	LIST_TITLE,
	SECTION_LABEL,
} from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiCopyButton } from "@/ui/UiCopyButton";
import { UiSpinner } from "@/ui/UiSpinner";

import type { LiquidAssetMetadata } from "../domain/LiquidAsset";
import { LiquidBalanceHeadline } from "./LiquidBalanceHeadline";
import { LiquidTxDetailSheet, UNLISTED_ASSET_NOTE } from "./LiquidTxDetailSheet";
import { LiquidTxStatusBadge } from "./LiquidTxStatus";

export function LiquidAssetView({
	actions,
	activity,
	chain,
	token,
}: {
	actions: ReactNode;
	activity: PortfolioViewActivityFeed;
	chain: ChainRecord;
	token: PortfolioViewAsset;
}) {
	return (
		<>
			<div className="flex flex-col items-center gap-3">
				<LiquidBalanceHeadline maxSize={48} native={token} />
				<UiCopyButton
					className="glass text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-2xl px-4 py-2 font-mono text-[11px] leading-4 transition-colors"
					value={token.id}
				>
					{(copied) => (
						<>
							<span className="flex flex-col text-left" aria-label="Asset ID">
								<span>{token.id.slice(0, token.id.length / 2)}</span>
								<span>{token.id.slice(token.id.length / 2)}</span>
							</span>
							<HugeiconsIcon
								className="shrink-0"
								icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
								size={14}
							/>
						</>
					)}
				</UiCopyButton>
				{(token.metadata as LiquidAssetMetadata).verified ? null : (
					<p className="text-muted-foreground text-center text-[13px]">{UNLISTED_ASSET_NOTE}</p>
				)}
			</div>
			{actions}
			<LiquidActivityList chain={chain} feed={activity} token={token} />
		</>
	);
}

function LiquidActivityList({
	chain,
	feed,
	token,
}: {
	chain: ChainRecord;
	feed: PortfolioViewActivityFeed;
	token: PortfolioViewAsset;
}) {
	return (
		<div className="flex flex-col gap-2">
			<p className={SECTION_LABEL}>Activity</p>
			<LiquidActivityBody chain={chain} feed={feed} token={token} />
		</div>
	);
}

const ESTIMATED_ROW_HEIGHT = 72;
const ACTIVITY_SCROLL_SELECTOR = '[data-slot="scroll-area-viewport"]';

type ActivityRow =
	| { kind: "header"; label: string }
	| { item: PortfolioViewActivity; kind: "item" };

function buildActivityRows(items: PortfolioViewActivity[]): ActivityRow[] {
	const now = dayjs();
	const todayKey = now.format("YYYY-MM-DD");
	const yesterdayKey = now.subtract(1, "day").format("YYYY-MM-DD");

	const labelFor = (item: PortfolioViewActivity): string => {
		if (item.status === "pending" || item.timestamp === null) return "Pending";

		const day = handleTimestamp(item.timestamp);
		const dayKey = day.format("YYYY-MM-DD");

		if (dayKey === todayKey) return "Today";
		if (dayKey === yesterdayKey) return "Yesterday";

		return day.format("MMM D, YYYY");
	};

	const rows: ActivityRow[] = [];
	let currentLabel: string | null = null;

	for (const item of items) {
		const label = labelFor(item);

		if (label !== currentLabel) {
			rows.push({ kind: "header", label });
			currentLabel = label;
		}

		rows.push({ item, kind: "item" });
	}

	return rows;
}

function ActivitySectionHeader({ label }: { label: string }) {
	return <p className={cn(SECTION_LABEL, "pt-4 pb-2")}>{label}</p>;
}

function LiquidActivityBody({
	chain,
	feed,
	token,
}: {
	chain: ChainRecord;
	feed: PortfolioViewActivityFeed;
	token: PortfolioViewAsset;
}) {
	const { decimals, symbol } = token;
	const [selected, setSelected] = useState<PortfolioViewActivity | null>(null);
	const [scrollEl, setScrollEl] = useState<HTMLElement | null>(null);
	const [scrollMargin, setScrollMargin] = useState(0);
	const listRef = useRef<HTMLDivElement | null>(null);

	const setListEl = useCallback((node: HTMLDivElement | null) => {
		listRef.current = node;
		setScrollEl(node?.closest<HTMLElement>(ACTIVITY_SCROLL_SELECTOR) ?? null);
	}, []);

	const { hasMore, isLoadingMore, onLoadMore } = feed;

	const rows = useMemo(() => buildActivityRows(feed.items), [feed.items]);
	const count = rows.length;

	const virtualizer = useVirtualizer({
		count,
		estimateSize: () => ESTIMATED_ROW_HEIGHT,
		getItemKey: (index) => {
			const row = rows[index];

			if (!row) return index;

			return row.kind === "header" ? `header:${row.label}` : row.item.id;
		},
		getScrollElement: () => scrollEl,
		overscan: 6,
		scrollMargin,
	});

	useLayoutEffect(() => {
		const list = listRef.current;

		if (!scrollEl || !list) return;

		const measure = () => {
			const next =
				list.getBoundingClientRect().top -
				scrollEl.getBoundingClientRect().top +
				scrollEl.scrollTop;

			setScrollMargin((prev) => (Math.abs(prev - next) > 0.5 ? next : prev));
		};

		measure();
		const observer = new ResizeObserver(measure);

		observer.observe(scrollEl);

		return () => observer.disconnect();
	}, [scrollEl, count]);

	const virtualItems = virtualizer.getVirtualItems();
	const lastIndex = virtualItems.at(-1)?.index ?? -1;

	useEffect(() => {
		if (count > 0 && lastIndex >= count - 1 && hasMore && !isLoadingMore) {
			onLoadMore();
		}
	}, [count, lastIndex, hasMore, isLoadingMore, onLoadMore]);

	if (count === 0) {
		if (feed.isLoading) {
			return (
				<div className="text-muted-foreground flex items-center justify-center gap-2 py-6 text-sm">
					<UiSpinner className="size-4" /> Loading…
				</div>
			);
		}

		if (feed.error) {
			return (
				<EmptyState
					icon={Alert02Icon}
					note="Try again in a moment."
					title="Couldn’t load activity"
				/>
			);
		}

		return (
			<EmptyState
				icon={Clock01Icon}
				note="Transactions with this asset show here."
				title="No activity yet"
			/>
		);
	}

	return (
		<div className="flex flex-col">
			<div
				ref={setListEl}
				className="relative w-full"
				style={{ height: virtualizer.getTotalSize() }}
			>
				{virtualItems.map((virtualItem) => {
					const row = rows[virtualItem.index];

					if (!row) return null;

					return (
						<div
							key={virtualItem.key}
							ref={virtualizer.measureElement}
							data-index={virtualItem.index}
							className="absolute top-0 left-0 w-full pb-1"
							style={{ transform: `translateY(${virtualItem.start - scrollMargin}px)` }}
						>
							{row.kind === "header" ? (
								<ActivitySectionHeader label={row.label} />
							) : (
								<LiquidActivityRow
									decimals={decimals}
									item={row.item}
									onOpen={() => setSelected(row.item)}
									symbol={symbol}
								/>
							)}
						</div>
					);
				})}
			</div>

			{feed.isLoadingMore ? (
				<div className="text-muted-foreground flex items-center justify-center gap-2 py-3 text-xs">
					<UiSpinner className="size-3" /> Loading…
				</div>
			) : null}

			<LiquidTxDetailSheet
				chain={chain}
				item={selected}
				onClose={() => setSelected(null)}
				token={token}
			/>
		</div>
	);
}

function LiquidActivityRow({
	decimals,
	item,
	onOpen,
	symbol,
}: {
	decimals: number;
	item: PortfolioViewActivity;
	onOpen: () => void;
	symbol: string;
}) {
	const isSent = item.direction === "sent";
	const isPending = item.status === "pending";

	return (
		<button className={LIST_CARD} onClick={onOpen} type="button">
			<div className={LIST_GLYPH}>
				<HugeiconsIcon icon={isSent ? ArrowUpRight01Icon : ArrowDownLeft01Icon} size={18} />
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<div className="flex items-center gap-2">
					<p className={cn(LIST_TITLE, "capitalize")}>{item.direction}</p>
					{isPending ? <LiquidTxStatusBadge status="pending" /> : null}
				</div>
				<p className={LIST_SUBTITLE}>
					{isSent ? "To" : "From"}: {item.counterparty}
				</p>
			</div>
			<p className={cn(LIST_AMOUNT, "text-base")}>
				{isSent ? "−" : "+"}
				{groupThousands(formatUnits(item.amount, decimals))} {symbol}
			</p>
		</button>
	);
}
