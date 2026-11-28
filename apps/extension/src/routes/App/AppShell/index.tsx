import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/theme/utils";

import { AppGlow } from "../components/AppGlow";
import { AppFooter } from "./components/AppFooter";

/** The bar shows on the two top-level screens only; inner screens lead back with their own header. */
const BAR_PATHS = new Set(["/app", "/app/settings"]);

export function AppShell({ children }: { children: ReactNode }) {
	const { pathname } = useLocation();
	const path = pathname.replace(/\/$/, "");
	const active = path.startsWith("/app/settings") ? "settings" : "home";
	const showsBar = BAR_PATHS.has(path);

	return (
		<div
			className={cn(
				"bg-background text-foreground relative isolate flex size-full min-h-0 flex-col overflow-clip",
				showsBar && "[--bar-space:74px]",
			)}
		>
			<AppGlow />
			<div className="absolute z-10 size-full min-h-0 overflow-hidden">{children}</div>
			{showsBar ? (
				<div className="absolute inset-x-0 bottom-0 z-20">
					<AppFooter active={active} />
				</div>
			) : null}
		</div>
	);
}
