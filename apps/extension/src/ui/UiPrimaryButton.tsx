import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";

import { cn } from "@/theme/utils";

import arrowUpRight from "./assets/arrow-up-right.svg";
import { UiButton, UiButtonVariants } from "./UiButton/base";

export const PRIMARY_LAYOUT = "w-full justify-between py-1 pr-1 pl-6";

export const OUTLINE_PILL = "glass-strong h-[54px] text-lg font-normal";

export const OUTLINE_LINK = cn(UiButtonVariants({ variant: "outline" }), OUTLINE_PILL);

export function primaryLink(outline = false): string {
	return cn(
		UiButtonVariants({ size: "cta", variant: outline ? "outline" : "default" }),
		PRIMARY_LAYOUT,
		outline && OUTLINE_PILL,
	);
}

export const SMALL_PILL = "glass-strong h-9 rounded-full px-4 text-[13px] font-normal";

export const BUTTON_PAIR = "grid grid-cols-2 gap-1 *:h-12 *:text-base";

export const DANGER_PILL = `${OUTLINE_PILL} text-jetty-red`;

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
