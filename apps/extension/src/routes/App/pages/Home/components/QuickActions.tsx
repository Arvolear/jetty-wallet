import { Link } from "@tanstack/react-router";

import arrowDownLeft from "../assets/arrow-down-left.svg";
import arrowUpRight from "../assets/arrow-up-right.svg";
import clock from "../assets/clock.svg";

const ACTION =
	"glass glass-strong bg-jetty-ink/35 flex flex-1 items-end justify-center gap-1 rounded-full px-1 pt-[11px] pb-[13px] text-[15px] leading-5 font-medium transition-colors hover:bg-jetty-paper/5";

/** `waiting` adds the Activity action, badged with how many transactions are still pending. */
export function QuickActions({ assetId, waiting }: { assetId?: string; waiting?: number }) {
	return (
		<div className="flex gap-1">
			<Link to="/app/receive" className={ACTION}>
				Receive
				<img alt="" className="size-[18px]" src={arrowDownLeft} />
			</Link>
			<Link to="/app/send" search={assetId ? { asset: assetId } : undefined} className={ACTION}>
				Send
				<img alt="" className="size-[18px]" src={arrowUpRight} />
			</Link>
			{waiting === undefined ? null : (
				<Link to="/app/activity" className={ACTION}>
					Activity
					<img alt="" className="size-[18px]" src={clock} />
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
