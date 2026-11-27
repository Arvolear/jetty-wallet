import type { ReactNode } from "react";

import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import { LIST_SUBTITLE, LIST_TITLE } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";

import { DappAvatar } from "./DappAvatar";

const TRANSPORT_LABEL: Record<ConnectedDappView["transport"], string> = {
	injected: "Injected",
	walletconnect: "WalletConnect",
};

export function DappIdentity({
	className,
	dapp,
	secondary,
}: {
	className?: string;
	dapp: ConnectedDappView;
	secondary?: ReactNode;
}) {
	return (
		<div className={cn("flex min-w-0 items-center gap-2.5", className)}>
			<DappAvatar className="size-8 shrink-0" seed={dapp.url ?? dapp.label} />
			<div className="flex min-w-0 flex-1 flex-col">
				<span className={LIST_TITLE}>{dapp.label}</span>
				<span className={LIST_SUBTITLE}>
					{TRANSPORT_LABEL[dapp.transport]}
					{secondary ? <> · {secondary}</> : null}
				</span>
			</div>
		</div>
	);
}
