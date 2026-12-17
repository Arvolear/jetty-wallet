import type { ReactNode } from "react";

import { AssetAvatar } from "@/routes/App/components/AssetAvatar";
import { FIELD_LABEL_ROW, GLASS_CARD, ROW_DIVIDER, SECTION_LABEL } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";

import type { ShownAsset } from "./ShownAsset";

export function ConfirmationSection({
	title,
	aside,
	plain = false,
	children,
}: {
	title: string;
	aside?: ReactNode;
	plain?: boolean;
	children?: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-2">
			<header className={FIELD_LABEL_ROW}>
				<h2 className="uppercase opacity-50">{title}</h2>
				{aside}
			</header>
			{children === undefined ? null : plain ? (
				children
			) : (
				<div className={cn(GLASS_CARD, "overflow-clip px-4")}>{children}</div>
			)}
		</section>
	);
}

export const CARD_ROW = cn(ROW_DIVIDER, "-mx-4 py-3 pr-4 pl-3");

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
			<AssetAvatar id={asset.id} symbol={asset.ticker} />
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
			<h2 className={SECTION_LABEL}>{title}</h2>
			<div
				className={cn(
					GLASS_CARD,
					"max-h-38 overflow-y-auto px-4 py-3 font-mono text-sm break-words whitespace-pre-wrap",
				)}
			>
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

/** Filled shapes with the mark cut out, as the free icon set draws outlines only. */
const NOTE_ICONS = {
	info: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z M12 6.5a1.25 1.25 0 1 1 0 2.5a1.25 1.25 0 1 1 0-2.5Z M10.9 11.6a1.1 1.1 0 0 1 2.2 0v5a1.1 1.1 0 0 1-2.2 0Z",
	warning:
		"M10.27 3.5a2 2 0 0 1 3.46 0l8.03 13.9a2 2 0 0 1-1.73 3H3.97a2 2 0 0 1-1.73-3Z M10.9 9a1.1 1.1 0 0 1 2.2 0v4.5a1.1 1.1 0 0 1-2.2 0Z M12 15.5a1.25 1.25 0 1 1 0 2.5a1.25 1.25 0 1 1 0-2.5Z",
};

const NOTE_TONES = {
	info: "border-jetty-blue/20 bg-jetty-blue/5 text-jetty-blue",
	pq: "border-jetty-orange/40 bg-jetty-orange/7 text-jetty-paper",
	warning: "border-jetty-yellow/20 bg-jetty-yellow/5 text-jetty-yellow",
};

export function ConfirmationNote({
	tone = "info",
	children,
}: {
	tone?: "info" | "pq" | "warning";
	children: ReactNode;
}) {
	return (
		<div
			role="note"
			className={cn(
				"flex items-center gap-3 rounded-2xl border py-3 pr-6 pl-4 text-sm",
				NOTE_TONES[tone],
			)}
		>
			<svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-current">
				<path fillRule="evenodd" d={NOTE_ICONS[tone === "warning" ? "warning" : "info"]} />
			</svg>
			<span className="opacity-80">{children}</span>
		</div>
	);
}

export function DappProvided({ children = "Provided by the dapp" }: { children?: ReactNode }) {
	return <span className="text-dapp/80 text-xs">{children}</span>;
}
