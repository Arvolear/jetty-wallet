import { chainGroupUis } from "@/routes/App/chainGroupUis";
import { useHome } from "@/routes/App/pages/Home/HomeContext";
import eyeClosed from "@/routes/LocalAuth/assets/eye-closed.svg";
import { useHiddenAmounts } from "@/store/amounts";
import { UiSpinner } from "@/ui/UiSpinner";

import eye from "../../../assets/eye.svg";

export function BalanceSummary({
	error,
	isSyncing,
	native,
}: {
	error: string | null;
	isSyncing: boolean;
	native: { amount: bigint; decimals: number; symbol: string } | null;
}) {
	const { chain } = useHome();
	const BalanceHeadline = chainGroupUis[chain.chainGroupId]?.BalanceHeadline;

	if (!native || !BalanceHeadline) {
		return (
			<div className="flex flex-col items-center gap-2 py-6">
				<div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full text-xl">
					—
				</div>
				{isSyncing ? (
					<p className="text-muted-foreground flex items-center gap-1.5 text-sm">
						<UiSpinner className="size-3.5" /> Syncing…
					</p>
				) : error ? (
					<p className="text-destructive text-sm">Couldn't sync — retrying…</p>
				) : (
					<p className="text-muted-foreground text-sm">No assets yet</p>
				)}
			</div>
		);
	}

	return (
		<div className="flex flex-col items-center gap-1">
			<HideAmountsToggle />
			<BalanceHeadline native={native} />
		</div>
	);
}

function HideAmountsToggle() {
	const { hidden, toggle } = useHiddenAmounts();

	return (
		<button
			type="button"
			aria-label={hidden ? "Show balances" : "Hide balances"}
			aria-pressed={hidden}
			className="text-muted-foreground flex items-center gap-2 text-sm opacity-70 transition-opacity hover:opacity-100"
			onClick={toggle}
		>
			Wallet balance
			<span className="flex size-4 items-center justify-center">
				<img alt="" className={hidden ? "size-4" : "w-[14.33px]"} src={hidden ? eyeClosed : eye} />
			</span>
		</button>
	);
}
