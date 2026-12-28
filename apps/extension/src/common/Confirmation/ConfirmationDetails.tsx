import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import { GLASS_CARD } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiCollapsible, UiCollapsibleContent, UiCollapsibleTrigger } from "@/ui/UiCollapsible";

import { CARD_ROW } from "./ConfirmationParts";
import type { ShownAsset } from "./ShownAsset";

export function ConfirmationDetails({
	summary,
	children,
}: {
	summary?: string;
	children: ReactNode;
}) {
	return (
		<UiCollapsible defaultOpen className="flex flex-col gap-3">
			<UiCollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2 px-4 py-0.5 text-left text-[13px]">
				<span className="flex-1 uppercase opacity-50">Details</span>
				{summary !== undefined && <span className="opacity-50">{summary}</span>}
				<HugeiconsIcon
					icon={ArrowDown01Icon}
					className="size-3.5 transition-transform group-data-[panel-open]:rotate-180"
				/>
			</UiCollapsibleTrigger>
			<UiCollapsibleContent className="flex flex-col gap-3">{children}</UiCollapsibleContent>
		</UiCollapsible>
	);
}

export function DetailsGroup({ title, children }: { title?: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-2">
			{title !== undefined && <h3 className="px-4 text-sm">{title}</h3>}
			<div className={cn(GLASS_CARD, "overflow-clip px-4")}>{children}</div>
		</div>
	);
}

export function DetailsRow({
	address,
	addressByDapp = false,
	badge,
	detail,
	index,
	label,
	note,
	noteByDapp = false,
	value,
}: {
	/** Shown in full, over as many lines as it takes, so every character can be checked. */
	address?: string;
	addressByDapp?: boolean;
	badge?: ReactNode;
	detail?: string;
	index?: number;
	label: string;
	note?: ReactNode;
	noteByDapp?: boolean;
	value?: ReactNode;
}) {
	return (
		<div
			className={cn(
				CARD_ROW,
				"grid items-center gap-x-3",
				index === undefined
					? "grid-cols-[minmax(0,1fr)_auto]"
					: "grid-cols-[auto_minmax(0,1fr)_auto]",
			)}
		>
			{index !== undefined && (
				<span className="font-mono text-xs tabular-nums opacity-40">{index}</span>
			)}
			<span className="flex min-w-0 flex-col gap-0.5">
				{badge === undefined ? (
					<span className="text-base font-medium break-words">{label}</span>
				) : (
					<span className="flex items-center gap-2">
						<span className="text-base font-medium break-words">{label}</span>
						{badge}
					</span>
				)}
				{detail !== undefined && (
					<span className="truncate font-mono text-xs opacity-40">{detail}</span>
				)}
				{note !== undefined && (
					<span
						className={cn(
							"font-mono text-xs",
							noteByDapp ? "text-dapp/80 break-words" : "truncate opacity-40",
						)}
					>
						{note}
					</span>
				)}
				{address !== undefined && (
					<span
						className={cn(
							"font-mono text-xs break-all",
							addressByDapp ? "text-dapp/80" : "opacity-40",
						)}
					>
						{address}
					</span>
				)}
			</span>
			{value !== undefined && (
				<span className="text-right font-mono text-xs tabular-nums opacity-70">{value}</span>
			)}
		</div>
	);
}

export function count(amount: number, noun: string): string {
	return `${amount} ${noun}${amount === 1 ? "" : "s"}`;
}

/** Any issuer can take any ticker, so each asset shows its issuer and its ID in full. */
export function AssetsGroup({ assets }: { assets: readonly ShownAsset[] }) {
	const unique = [...new Map(assets.map((asset) => [asset.id, asset])).values()];

	return (
		<DetailsGroup title="Assets">
			{unique.map((asset) => (
				<DetailsRow
					key={asset.id}
					label={asset.ticker ?? "Unknown asset"}
					note={
						asset.issuerDomain ? (
							<span className="break-all whitespace-normal">{asset.issuerDomain}</span>
						) : undefined
					}
					address={asset.id}
				/>
			))}
		</DetailsGroup>
	);
}
