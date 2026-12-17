import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export const PQ_DAPP_NOTICE =
	"Dapps can't see PQ coins yet. To use them with a dapp, send them to a regular address.";

/** The notice, or with `shortOf` (formatted amounts) the version for a dapp request it would complete. */
export function PqDappNotice({ shortOf }: { shortOf?: { held: string; missing: string } }) {
	return (
		<p className="border-jetty-orange/40 bg-jetty-orange/7 text-jetty-paper flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm">
			<HugeiconsIcon className="mt-0.5 shrink-0" icon={InformationCircleIcon} size={16} />
			{shortOf === undefined
				? PQ_DAPP_NOTICE
				: `The PQ address holds ${shortOf.held}, but the dapp can't see PQ coins yet. To complete the request, send ${shortOf.missing} to a regular address.`}
		</p>
	);
}
