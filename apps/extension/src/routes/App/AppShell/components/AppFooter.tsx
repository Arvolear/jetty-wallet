import { Link } from "@tanstack/react-router";

import { cn } from "@/theme/utils.ts";

import homeIcon from "../assets/home.svg";
import settingsIcon from "../assets/settings.svg";

export type AppTab = "home" | "settings";

const TABS = [
	{ icon: homeIcon, label: "Home", tab: "home", to: "/app" },
	{ icon: settingsIcon, label: "Settings", tab: "settings", to: "/app/settings" },
] as const;

export function AppFooter({ active }: { active: AppTab }) {
	return (
		<nav className="border-jetty-line bg-jetty-ink flex h-[74px] gap-1 rounded-t-3xl border-t px-6 py-3">
			{TABS.map(({ icon, label, tab, to }) => {
				const isActive = tab === active;

				return (
					<Link
						key={tab}
						to={to}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"flex flex-1 items-center justify-center gap-2 rounded-full pr-4 pl-3 text-[15px] font-medium transition-opacity",
							isActive ? "bg-card" : "opacity-50 hover:opacity-80",
						)}
					>
						<img alt="" className="size-[18px]" src={icon} />
						{label}
					</Link>
				);
			})}
		</nav>
	);
}
