import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";

import { cn } from "@/theme/utils";

import arrowUpRight from "./assets/arrow-up-right.svg";
import { UiButton } from "./UiButton/base";

/** The primary action's shape: the label on the left, an arrow in a light circle on the right. */
export const PRIMARY_LAYOUT = "w-full justify-between py-1 pr-1 pl-6";

/** A secondary action at the primary's height, as "Copy phrase" or "Import wallet". */
export const OUTLINE_PILL = "glass-strong h-[54px] text-lg font-normal";

/** A compact outline pill for a minor action inside a list, as "Show more". */
export const SMALL_PILL = "glass-strong h-9 rounded-full px-4 text-[13px] font-normal";

/** Two actions side by side, as Reject and Connect, a notch smaller than a lone button. */
export const BUTTON_PAIR = "grid grid-cols-2 gap-1 *:h-12 *:text-base";

/** An outline pill for actions that remove or disconnect something. */
export const DANGER_PILL = `${OUTLINE_PILL} text-jetty-red`;

/** A lone remove or disconnect action, shaped like the primary with a cross for the arrow. */
export function UiDangerButton({ children, className, ...props }: ComponentProps<typeof UiButton>) {
	return (
		<UiButton
			size="cta"
			variant="outline"
			className={cn(PRIMARY_LAYOUT, DANGER_PILL, className)}
			{...props}
		>
			{children}
			<span className="flex size-[46px] shrink-0 items-center justify-center">
				<HugeiconsIcon icon={Cancel01Icon} className="size-6" />
			</span>
		</UiButton>
	);
}

/** The arrow sits in a light circle, or bare and light on an outline button. */
export function PrimaryArrow({ outline = false }: { outline?: boolean }) {
	return (
		<span
			className={cn(
				"flex size-[46px] shrink-0 items-center justify-center rounded-full",
				!outline && "bg-jetty-paper",
			)}
		>
			<img alt="" className={cn("size-6", outline && "invert")} src={arrowUpRight} />
		</span>
	);
}

export function UiPrimaryButton({
	children,
	className,
	...props
}: ComponentProps<typeof UiButton>) {
	return (
		<UiButton size="cta" className={cn(PRIMARY_LAYOUT, className)} {...props}>
			{children}
			<PrimaryArrow outline={props.variant === "outline"} />
		</UiButton>
	);
}
