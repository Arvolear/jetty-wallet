import { CheckmarkCircle02Icon, Copy01Icon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { type ReactNode, useRef } from "react";

import { cn } from "@/theme/utils.ts";
import { UiButtonVariants } from "@/ui/UiButton/base";
import { UiCopyButton } from "@/ui/UiCopyButton";
import { UiDrawer, UiDrawerContent, UiDrawerHeader, UiDrawerTitle } from "@/ui/UiDrawer";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

const SHEET_CARD = "glass bg-jetty-ink/60 flex flex-col rounded-2xl";

/** The padding and rhythm shared by every bottom sheet. */
export const SHEET_BODY = "flex min-h-0 flex-col gap-6 overflow-y-auto px-6 pt-6 pb-6";

export type TransactionSheetContent = {
	actions?: ReactNode;
	copies: { label: string; note?: string; value: string }[];
	explorerUrl: string | null;
	/** The amount and its ticker, as "+0.2413 L-BTC". */
	headline: string;
	icon: IconSvgElement;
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

/** The amount large and the ticker beside it in grey. */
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

/** A glass card of label and value rows. */
export function SheetRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
	return (
		<dl className={SHEET_CARD}>
			{rows.map(({ label, value }, at) => (
				<div
					className="border-jetty-line flex min-h-[50px] items-center gap-3 border-b px-4 py-3 text-base last:border-b-0"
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

/** An outline pill that opens a page in a new tab, as an explorer link. */
export function SheetLink({ children, href }: { children: ReactNode; href: string }) {
	return (
		<a
			className={cn(UiButtonVariants({ variant: "outline" }), OUTLINE_PILL, "w-full")}
			href={href}
			rel="noreferrer"
			target="_blank"
		>
			<HugeiconsIcon icon={LinkSquare02Icon} size={18} />
			{children}
		</a>
	);
}

export function SheetCopy({ label, note, value }: { label: string; note?: string; value: string }) {
	return (
		<div className="flex flex-col gap-2">
			<span className="px-4 text-base opacity-50">{label}</span>
			<UiCopyButton
				className={cn(
					SHEET_CARD,
					"hover:bg-jetty-paper/5 flex-row items-start gap-3 px-4 py-3 text-left transition-colors",
				)}
				value={value}
			>
				{(copied) => (
					<>
						<span className="min-w-0 flex-1 font-mono text-sm leading-[22px] break-all">
							{value}
						</span>
						<HugeiconsIcon
							className="mt-[3px] shrink-0 opacity-50"
							icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
							size={16}
						/>
					</>
				)}
			</UiCopyButton>
			{note ? <p className="text-muted-foreground px-4 text-sm">{note}</p> : null}
		</div>
	);
}
