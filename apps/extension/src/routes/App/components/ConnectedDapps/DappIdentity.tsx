import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import { LIST_SUBTITLE, LIST_TITLE } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";

import { DappAvatar } from "./DappAvatar";

export function DappIdentity({ className, dapp }: { className?: string; dapp: ConnectedDappView }) {
	return (
		<div className={cn("flex min-w-0 items-center gap-2.5", className)}>
			<DappAvatar className="size-8 shrink-0" seed={dapp.url ?? dapp.label} />
			<div className="flex min-w-0 flex-1 flex-col">
				<span className={LIST_TITLE}>{dapp.label}</span>
				<span className={LIST_SUBTITLE}>
					{pluralize(dapp.methods.length, "method")} · {pluralize(dapp.chains.length, "network")}
				</span>
			</div>
		</div>
	);
}

function pluralize(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
