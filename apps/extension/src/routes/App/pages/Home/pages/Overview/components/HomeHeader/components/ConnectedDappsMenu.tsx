import { PlugSocketIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { ConnectedDappsList, useConnectedDapps } from "@/routes/App/components/ConnectedDapps";
import { useHome } from "@/routes/App/pages/Home/HomeContext";
import {
	UiDropdownMenu,
	UiDropdownMenuContent,
	UiDropdownMenuGroup,
	UiDropdownMenuLabel,
	UiDropdownMenuTrigger,
} from "@/ui/UiDropdownMenu";

export function ConnectedDappsMenu() {
	const { accountGroup } = useHome();
	const { dapps, isError, isLoading, revoke, revokingKey } = useConnectedDapps(accountGroup?.id);
	const count = dapps.length;

	return (
		<UiDropdownMenu>
			<UiDropdownMenuTrigger
				aria-label={`Connected dapps (${count})`}
				className="text-muted-foreground hover:bg-jetty-paper/5 hover:text-jetty-paper focus-visible:ring-ring relative flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
			>
				<HugeiconsIcon icon={PlugSocketIcon} size={18} />
				{count > 0 ? (
					<span className="bg-jetty-orange text-jetty-ink absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-bold">
						{count}
					</span>
				) : null}
			</UiDropdownMenuTrigger>
			<UiDropdownMenuContent align="end" className="min-w-72">
				<UiDropdownMenuGroup>
					<UiDropdownMenuLabel>Connected dapps</UiDropdownMenuLabel>
					<div className="max-h-80 overflow-y-auto">
						<ConnectedDappsList
							dapps={dapps}
							isError={isError}
							isLoading={isLoading}
							onRevoke={revoke}
							revokingKey={revokingKey}
						/>
					</div>
				</UiDropdownMenuGroup>
			</UiDropdownMenuContent>
		</UiDropdownMenu>
	);
}
