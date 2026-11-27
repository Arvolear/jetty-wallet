import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/theme/utils";

type Icon = ComponentProps<typeof HugeiconsIcon>["icon"];

export const settingsRowClass =
	"flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors";

export function SettingsRowContent({
	icon,
	label,
	trailing,
}: {
	icon: Icon;
	label: string;
	trailing?: ReactNode;
}) {
	return (
		<>
			<HugeiconsIcon className="text-muted-foreground shrink-0" icon={icon} size={18} />
			<span className="flex-1 text-sm font-medium">{label}</span>
			{trailing ?? (
				<HugeiconsIcon
					className="text-muted-foreground/60 shrink-0"
					icon={ArrowRight01Icon}
					size={16}
				/>
			)}
		</>
	);
}

/** The small outlined tag at the end of a settings row, as "Switch" or "15 mins". */
export const SETTINGS_CHIP =
	"border-jetty-line bg-jetty-ink flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium opacity-70 transition-opacity hover:opacity-100";

export function SettingsRowSoon() {
	return <span className={cn(SETTINGS_CHIP, "uppercase")}>Soon</span>;
}
