import eye from "@/routes/App/pages/Home/assets/eye.svg";
import { useHiddenAmounts } from "@/store/amounts";
import eyeClosed from "@/ui/assets/eye-closed.svg";

/** The balance caption, whose eye hides every amount. */
export function HideAmountsToggle({ label }: { label: string }) {
	const { hidden, toggle } = useHiddenAmounts();

	return (
		<button
			type="button"
			aria-label={hidden ? "Show balances" : "Hide balances"}
			aria-pressed={hidden}
			className="text-muted-foreground flex items-center gap-2 text-sm opacity-70 transition-opacity hover:opacity-100"
			onClick={toggle}
		>
			{label}
			<span className="flex size-4 items-center justify-center">
				<img alt="" className={hidden ? "size-4" : "w-[14.33px]"} src={hidden ? eyeClosed : eye} />
			</span>
		</button>
	);
}
