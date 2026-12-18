import { LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { type ReactNode, useRef } from "react";

import { PqBadge } from "@/common/PqBadge";
import { GLASS_CARD, ROW_DIVIDER } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import { UiCopyCard } from "@/ui/UiCopyButton";
import { UiDrawer, UiDrawerContent, UiDrawerHeader, UiDrawerTitle } from "@/ui/UiDrawer";
import { OUTLINE_LINK } from "@/ui/UiPrimaryButton";

export const SHEET_BODY = "flex min-h-0 flex-col gap-6 overflow-y-auto px-6 pt-2 pb-6";

export type TransactionSheetContent = {
	actions?: ReactNode;
	copies: { label: string; note?: string; value: string }[];
	explorerUrl: string | null;
	headline: string;
	icon: IconSvgElement;
	pq?: boolean;
	rows: { label: string; value: ReactNode }[];
};

export function TransactionSheet({
	content,
	onClose,
}: {
	content: TransactionSheetContent | null;
	onClose: () => void;
}) {
	// Keeps the last content on screen while the drawer animates closed.
	const shown = useRef(content);

	if (content) shown.current = content;

	const active = content ?? shown.current;

	return (
		<UiDrawer
			open={content !== null}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<UiDrawerContent className="max-h-[85vh]">
				{active ? (
					<div className={SHEET_BODY}>
						<UiDrawerHeader className="items-center gap-2 p-0">
							<UiDrawerTitle className="text-muted-foreground flex items-center gap-2 text-sm font-normal opacity-70">
								<HugeiconsIcon icon={active.icon} size={16} />
								Transaction
								{active.pq ? <PqBadge /> : null}
							</UiDrawerTitle>
							<Headline text={active.headline} />
						</UiDrawerHeader>

						<SheetRows rows={active.rows} />

						{active.copies.map((copy) => (
							<SheetCopy key={`${copy.label}:${copy.value}`} {...copy} />
						))}

						{active.actions}

						{active.explorerUrl ? (
							<SheetLink href={active.explorerUrl}>View on explorer</SheetLink>
						) : null}
					</div>
				) : null}
			</UiDrawerContent>
		</UiDrawer>
	);
}

function Headline({ text }: { text: string }) {
	const space = text.lastIndexOf(" ");
	const amount = space === -1 ? text : text.slice(0, space);
	const ticker = space === -1 ? "" : text.slice(space + 1);

	return (
		<p className="flex max-w-full items-baseline justify-center gap-2.5">
			<span className="truncate text-[32px] font-bold">{amount}</span>
			{ticker ? (
				<span className="text-muted-foreground shrink-0 text-xl font-medium">{ticker}</span>
			) : null}
		</p>
	);
}

export function SheetRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
	return (
		<dl className={cn(GLASS_CARD, "flex flex-col")}>
			{rows.map(({ label, value }, at) => (
				<div
					className={cn(ROW_DIVIDER, "flex min-h-[50px] items-center gap-3 px-4 py-3 text-base")}
					// oxlint-disable-next-line react/no-array-index-key -- labels repeat, as with two assets received
					key={`${label}:${at}`}
				>
					<dt className="shrink-0 opacity-50">{label}</dt>
					<dd className="flex min-w-0 flex-1 justify-end truncate font-medium">{value}</dd>
				</div>
			))}
		</dl>
	);
}

export function SheetLink({ children, href }: { children: ReactNode; href: string }) {
	return (
		<a className={cn(OUTLINE_LINK, "w-full")} href={href} rel="noreferrer" target="_blank">
			<HugeiconsIcon icon={LinkSquare02Icon} size={18} />
			{children}
		</a>
	);
}

export function SheetCopy({ label, note, value }: { label: string; note?: string; value: string }) {
	return (
		<div className="flex flex-col gap-2">
			<span className="px-4 text-base opacity-50">{label}</span>
			<UiCopyCard value={value} />
			{note ? <p className="text-muted-foreground px-4 text-sm">{note}</p> : null}
		</div>
	);
}
