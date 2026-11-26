import type { ComponentProps } from "react";

import { cn } from "@/theme/utils";

import arrowUpRight from "./assets/arrow-up-right.svg";
import { UiButton } from "./UiButton/base";

/** The primary action's shape: the label on the left, an arrow in a light circle on the right. */
export const PRIMARY_LAYOUT = "w-full justify-between py-1 pr-1 pl-6";

export function PrimaryArrow() {
	return (
		<span className="bg-jetty-paper flex size-[46px] shrink-0 items-center justify-center rounded-full">
			<img alt="" className="size-6" src={arrowUpRight} />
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
			<PrimaryArrow />
		</UiButton>
	);
}
