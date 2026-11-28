import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";

import { GLASS_CARD, ROW_DIVIDER } from "@/theme/surfaces";
import { cn } from "@/theme/utils";

type Icon = ComponentProps<typeof HugeiconsIcon>["icon"];

export const SETTINGS_CARD = cn(GLASS_CARD, "flex flex-col overflow-hidden");

export const SETTINGS_ROW = cn(
	ROW_DIVIDER,
	"group flex w-full items-center gap-3 py-3 pr-4 pl-3 text-left disabled:pointer-events-none",
);

export function SettingsRowLabel({ icon, label }: { icon: Icon; label: string }) {
	return (
		<span className="flex h-[26px] flex-1 items-center gap-3 opacity-90 transition-opacity group-hover:opacity-100">
			<HugeiconsIcon className="shrink-0" icon={icon} size={20} />
			<span className="text-base font-medium">{label}</span>
		</span>
	);
}

export function SettingsRowArrow() {
	return (
		<HugeiconsIcon
			className="shrink-0 opacity-50 transition-opacity group-hover:opacity-100"
			icon={ArrowRight01Icon}
			size={18}
		/>
	);
}

export const SETTINGS_CHIP =
	"border-jetty-line bg-jetty-ink flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium opacity-70 transition-opacity hover:opacity-100";

export const SETTINGS_ROW_SOON = "pointer-events-none opacity-50 [&>span:first-child]:opacity-50";

export function SettingsRowSoon() {
	return <span className={cn(SETTINGS_CHIP, "uppercase")}>Soon</span>;
}
