import { Alert02Icon, PlugSocketIcon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { EmptyState } from "@/common/EmptyState";
import type { ConnectedDappView } from "@/core/dapp-sessions/model";

import { connectedDappKey } from "./useConnectedDapps";

export function ConnectedDappRows({
	className = "flex flex-col",
	dapps,
	isError,
	isLoading,
	row,
}: {
	/** The list's container, so a screen can set the rows in a card. */
	className?: string;
	dapps: ConnectedDappView[];
	isError: boolean;
	isLoading: boolean;
	row: (dapp: ConnectedDappView, key: string) => ReactNode;
}) {
	if (isLoading) {
		return <ListMessage>Loading connected dapps…</ListMessage>;
	}

	if (isError) {
		return (
			<EmptyState
				icon={Alert02Icon}
				note="Try again in a moment."
				title="Couldn’t load connected dapps"
			/>
		);
	}

	if (dapps.length === 0) {
		return (
			<EmptyState
				icon={PlugSocketIcon}
				note="Dapps you connect to this account show here."
				title="No connected dapps"
			/>
		);
	}

	return <div className={className}>{dapps.map((dapp) => row(dapp, connectedDappKey(dapp)))}</div>;
}

function ListMessage({ children }: { children: ReactNode }) {
	return <p className="text-muted-foreground px-3 py-6 text-center text-sm">{children}</p>;
}
