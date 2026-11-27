import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppGlow } from "../components/AppGlow";
import { AppFooter } from "./components/AppFooter";

export function AppShell({ children }: { children: ReactNode }) {
	const { pathname } = useLocation();
	const active = pathname.startsWith("/app/settings") ? "settings" : "home";

	return (
		<div className="bg-background text-foreground relative isolate flex size-full min-h-0 flex-col overflow-hidden [--bar-space:74px]">
			<AppGlow />
			<div className="absolute z-10 size-full min-h-0 overflow-hidden">{children}</div>
			<div className="absolute inset-x-0 bottom-0 z-20">
				<AppFooter active={active} />
			</div>
		</div>
	);
}
