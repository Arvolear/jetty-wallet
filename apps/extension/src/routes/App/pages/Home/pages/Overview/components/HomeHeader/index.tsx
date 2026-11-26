import { AccountSwitcher } from "./components/AccountSwitcher";
import { ChainSelector } from "./components/ChainSelector";
import { ConnectedDappsMenu } from "./components/ConnectedDappsMenu";

export function HomeHeader() {
	return (
		<header className="relative flex shrink-0 items-center justify-between gap-2 px-6 pt-[23px]">
			<ChainSelector />
			<div className="flex shrink-0 items-center">
				<ConnectedDappsMenu />
				<AccountSwitcher />
			</div>
		</header>
	);
}
