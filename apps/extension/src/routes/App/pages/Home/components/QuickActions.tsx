import { Link } from "@tanstack/react-router";

import arrowDownLeft from "../assets/arrow-down-left.svg";
import arrowUpRight from "../assets/arrow-up-right.svg";
import clock from "../assets/clock.svg";

const ACTION =
	"bg-background hover:bg-accent relative flex flex-1 items-center justify-center gap-1 rounded-full border border-[#7f889c] px-1 py-3 text-base font-medium transition-colors";

/** `waiting` adds the Activity action, badged with how many transactions are still pending. */
export function QuickActions({ assetId, waiting }: { assetId?: string; waiting?: number }) {
	return (
		<div className="flex gap-1.5">
			<Link to="/app/receive" className={ACTION}>
				Receive
				<img alt="" className="size-5" src={arrowDownLeft} />
			</Link>
			<Link to="/app/send" search={assetId ? { asset: assetId } : undefined} className={ACTION}>
				Send
				<img alt="" className="size-5" src={arrowUpRight} />
			</Link>
			{waiting === undefined ? null : (
				<Link to="/app/activity" className={ACTION}>
					Activity
					<img alt="" className="size-5" src={clock} />
					{waiting > 0 ? (
						<span
							aria-label={`${waiting} pending`}
							className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full text-[0.65rem] font-semibold"
						>
							{waiting}
						</span>
					) : null}
				</Link>
			)}
		</div>
	);
}
