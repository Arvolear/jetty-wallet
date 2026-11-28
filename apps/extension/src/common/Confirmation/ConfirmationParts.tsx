import { Alert02Icon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import { cn } from "@/theme/utils.ts";

import type { ShownAsset } from "./ShownAsset";

const MARK_COLOURS = [
	"#7c3aed",
	"#f59e0b",
	"#0891b2",
	"#e11d48",
	"#10b981",
	"#3b82f6",
	"#f97316",
	"#d946ef",
];

export function ConfirmationSection({
	title,
	aside,
	plain = false,
	children,
}: {
	title: string;
	aside?: ReactNode;
	/** Leaves the content off the card, as the fee picker's own track. */
	plain?: boolean;
	children?: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-2">
			<header className="flex items-center justify-between gap-2 px-4 py-0.5 text-[13px]">
				<h2 className="uppercase opacity-50">{title}</h2>
				{aside}
			</header>
			{children === undefined ? null : plain ? (
				children
			) : (
				<div className="glass bg-jetty-ink/60 overflow-clip rounded-2xl px-4">{children}</div>
			)}
		</section>
	);
}

/** A row on a section card, its rule running edge to edge. */
export const CARD_ROW = "border-jetty-line -mx-4 border-t py-3 pr-4 pl-3 first:border-t-0";

export function AssetMark({ asset }: { asset: ShownAsset }) {
	return (
		<span
			aria-hidden="true"
			className="bg-jetty-line flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-medium"
			style={asset.ticker === undefined ? { background: markColour(asset.id, 0) } : undefined}
		>
			{asset.ticker?.charAt(0)}
		</span>
	);
}

export function AmountRow({
	asset,
	units,
	note,
}: {
	asset: ShownAsset;
	units: bigint;
	note?: string;
}) {
	const shownNote = note ?? asset.note;

	return (
		<div className={cn(CARD_ROW, "flex items-center gap-3")}>
			<AssetMark asset={asset} />
			<span className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="truncate text-base font-medium">{asset.label}</span>
				{shownNote !== undefined && <span className="text-[13px] opacity-40">{shownNote}</span>}
			</span>
			<span
				className={cn(
					"shrink-0 text-base font-medium tabular-nums",
					units >= 0n && "text-jetty-green",
				)}
			>
				{asset.amount(units, true)}
			</span>
		</div>
	);
}

export function FactRow({
	label,
	value,
	mono = false,
}: {
	label: string;
	value: string;
	mono?: boolean;
}) {
	return (
		<div className={cn(CARD_ROW, "flex flex-col gap-0.5")}>
			<span className="text-[13px] opacity-50">{label}</span>
			<span
				className={cn("text-base font-medium break-all", mono && "font-mono text-sm font-normal")}
			>
				{value}
			</span>
		</div>
	);
}

export function TextBlock({
	title,
	byDapp = false,
	children,
}: {
	title: string;
	byDapp?: boolean;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-2">
			<h2 className="px-4 py-0.5 text-[13px] uppercase opacity-50">{title}</h2>
			<div className="glass bg-jetty-ink/60 max-h-38 overflow-y-auto rounded-2xl px-4 py-3 font-mono text-sm break-words whitespace-pre-wrap">
				{children}
			</div>
			{byDapp && (
				<span className="px-4">
					<DappProvided />
				</span>
			)}
		</section>
	);
}

export function ConfirmationNote({
	tone = "info",
	children,
}: {
	tone?: "info" | "warning";
	children: ReactNode;
}) {
	return (
		<div
			role="note"
			className={cn(
				"flex items-center gap-3 rounded-2xl border py-3 pr-6 pl-4 text-sm",
				tone === "info"
					? "border-jetty-blue/20 bg-jetty-blue/5 text-jetty-blue"
					: "border-jetty-yellow/20 bg-jetty-yellow/5 text-jetty-yellow",
			)}
		>
			<HugeiconsIcon
				icon={tone === "info" ? InformationCircleIcon : Alert02Icon}
				className="size-5 shrink-0"
			/>
			<span className="opacity-80">{children}</span>
		</div>
	);
}

export function DappProvided({ children = "Provided by the dapp" }: { children?: ReactNode }) {
	return <span className="text-dapp/80 text-xs">{children}</span>;
}

function markColour(id: string, cell: number): string {
	const byte = Number.parseInt(id.slice(cell * 2, cell * 2 + 2), 16) || 0;
	return MARK_COLOURS[byte % MARK_COLOURS.length]!;
}
