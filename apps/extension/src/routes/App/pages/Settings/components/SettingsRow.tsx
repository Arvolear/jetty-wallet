import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";

import { cn } from "@/theme/utils";

type Icon = ComponentProps<typeof HugeiconsIcon>["icon"];

/** A glass card that stacks settings rows with thin dividers between them. */
export const SETTINGS_CARD = "glass bg-jetty-ink/60 flex flex-col overflow-hidden rounded-2xl";

export const SETTINGS_ROW =
	"group border-jetty-line flex w-full items-center gap-3 border-b py-3 pr-4 pl-3 text-left last:border-b-0 disabled:pointer-events-none";

/** A row's icon and label, which brighten while the row is hovered. */
export function SettingsRowLabel({ icon, label }: { icon: Icon; label: string }) {
	return (
		<span className="flex h-[26px] flex-1 items-center gap-3 opacity-90 transition-opacity group-hover:opacity-100">
			<HugeiconsIcon className="shrink-0" icon={icon} size={20} />
			<span className="text-base font-medium">{label}</span>
		</span>
	);
}

/** The arrow that ends a row leading to another screen. */
export function SettingsRowArrow() {
	return (
		<HugeiconsIcon
			className="shrink-0 opacity-50 transition-opacity group-hover:opacity-100"
			icon={ArrowRight01Icon}
			size={18}
		/>
	);
}

/** The small outlined tag at the end of a settings row, as "Switch" or "15 mins". */
export const SETTINGS_CHIP =
	"border-jetty-line bg-jetty-ink flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium opacity-70 transition-opacity hover:opacity-100";

/** The look of a row whose feature is still to come. */
export const SETTINGS_ROW_SOON = "pointer-events-none opacity-50 [&>span:first-child]:opacity-50";

export function SettingsRowSoon() {
	return <span className={cn(SETTINGS_CHIP, "uppercase")}>Soon</span>;
}
