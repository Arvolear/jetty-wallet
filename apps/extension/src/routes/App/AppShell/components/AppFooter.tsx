import { Link } from "@tanstack/react-router";
import { House, Settings } from "lucide-react";

import { cn } from "@/theme/utils.ts";

export type AppTab = "home" | "settings";

const TABS = [
	{ icon: House, label: "Home", tab: "home", to: "/app" },
	{ icon: Settings, label: "Settings", tab: "settings", to: "/app/settings" },
] as const;

export function AppFooter({ active }: { active: AppTab }) {
	return (
		<nav className="bg-background flex h-15 border-t">
			{TABS.map(({ icon: Icon, label, tab, to }) => {
				const isActive = tab === active;

				return (
					<Link
						key={tab}
						to={to}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
							isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
						)}
					>
						<Icon size={20} strokeWidth={isActive ? 2 : 1.6} />
						{label}
					</Link>
				);
			})}
		</nav>
	);
}
