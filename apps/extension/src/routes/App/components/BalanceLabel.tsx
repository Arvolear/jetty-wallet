import { CoinViewSwitch } from "./CoinViewSwitch";
import { HideAmountsToggle } from "./HideAmountsToggle";

export function BalanceLabel({ label, withCoinViews }: { label: string; withCoinViews: boolean }) {
	if (!withCoinViews) return <HideAmountsToggle label={label} />;

	return (
		<div className="flex items-center gap-2">
			<CoinViewSwitch />
			<HideAmountsToggle />
		</div>
	);
}
