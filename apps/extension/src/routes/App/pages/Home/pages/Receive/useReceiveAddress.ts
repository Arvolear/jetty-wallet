import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { accountsClient } from "@/core/accounts/application/accounts-rpc/client";

import type { PqReceive } from "./components/ReceiveView";

type ReceiveKeys = { accountGroupId: string; chainId: string };

export function useReceiveAddress(keys: ReceiveKeys) {
	return useQuery({
		queryFn: () => accountsClient.getReceiveAddress(),
		queryKey: ["receiveAddress", keys.accountGroupId, keys.chainId],
	});
}

/** Reveals the PQ address only on request, as the reveal starts tracking the PQ script. */
export function usePqAddress(keys: ReceiveKeys, riskAccepted: boolean) {
	const [requested, setRequested] = useState(false);
	const query = useQuery({
		enabled: requested,
		queryFn: async () => (await accountsClient.revealPqAddress()).address,
		queryKey: ["pqAddress", keys.accountGroupId, keys.chainId],
		staleTime: Number.POSITIVE_INFINITY,
	});

	const pq: PqReceive = query.data
		? { address: query.data, status: "ready" }
		: query.error
			? { message: query.error.message, status: "error" }
			: requested || riskAccepted
				? { status: "pending" }
				: { status: "locked" };

	return { pq, reveal: () => setRequested(true) };
}
