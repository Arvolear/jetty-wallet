import glow from "@jetty/theme/glow.svg";
import { ChevronLeftIcon } from "lucide-react";
import { useState } from "react";

import Dashboard from "@/app/dashboard";
import FormatSupport from "@/app/format";
import Home from "@/app/home";
import ManifestRunner from "@/app/manifest";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

type View = "developer" | "format" | "home" | "manifest";

export function App() {
	const [view, setView] = useState<View>("home");

	return (
		<TooltipProvider>
			<div className="pointer-events-none fixed top-10 -left-[103px] -z-10 flex h-[373px] w-[351px] items-center justify-center">
				<div className="relative h-[351px] w-[373px] rotate-90">
					<img alt="" className="absolute inset-[-61.49%_-57.95%] block max-w-none" src={glow} />
				</div>
			</div>
			{(() => {
				if (view === "home") {
					return (
						<Home
							onOpenDeveloper={() => setView("developer")}
							onOpenFormatSupport={() => setView("format")}
							onOpenManifestRunner={() => setView("manifest")}
						/>
					);
				}

				return (
					<div className="flex min-h-svh flex-col">
						<div className="mx-auto flex w-full max-w-4xl px-4 pt-4">
							<Button variant="ghost" size="sm" onClick={() => setView("home")}>
								<ChevronLeftIcon />
								Back to home
							</Button>
						</div>
						{(() => {
							if (view === "developer") {
								return <Dashboard />;
							}

							if (view === "format") {
								return <FormatSupport />;
							}

							return <ManifestRunner />;
						})()}
					</div>
				);
			})()}
			<Toaster />
		</TooltipProvider>
	);
}

export default App;
