import { UiPageSpinner } from "@/ui/UiSpinner";

import { useHome } from "../../HomeContext";
import { ReceiveView } from "./components/ReceiveView";
import { usePqAddress, useReceiveAddress } from "./useReceiveAddress";

export function ReceivePage() {
	const { accountGroup, chain } = useHome();
	const keys = { accountGroupId: accountGroup.id, chainId: chain.id };
	const query = useReceiveAddress(keys);
	const { pq, reveal } = usePqAddress(keys, query.data?.pqRiskAccepted ?? false);

	if (query.isPending) {
		return <UiPageSpinner />;
	}

	if (query.isError || !query.data) {
		const detail = query.error instanceof Error ? query.error.message : null;

		return (
			<div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-2 px-6 text-center text-sm">
				<p>Couldn&apos;t derive a receive address. Try again.</p>
				{detail ? <p className="text-destructive/80 text-xs break-words">{detail}</p> : null}
			</div>
		);
	}

	return (
		<ReceiveView
			address={query.data.address}
			accountName={accountGroup.name}
			chainName={chain.name}
			explicit={query.data.explicit}
			onRevealPq={reveal}
			pq={pq}
		/>
	);
}
