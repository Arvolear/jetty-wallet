import type { TransactionDraft } from "@jetty/tx-manifest";

import type { LiquidPqSigning } from "./LiquidRpc";

export function pqSigningAt(position: number, statefulLeaves: number): LiquidPqSigning {
	return position < statefulLeaves ? "stateful" : "stateless";
}

export function pqSigningOf(
	draft: Pick<TransactionDraft, "inputOrder">,
	statefulLeaves: number,
): Map<number, LiquidPqSigning> {
	const signing = new Map<number, LiquidPqSigning>();

	for (const [index, planned] of draft.inputOrder.entries()) {
		if (planned.source === "wallet") signing.set(index, pqSigningAt(signing.size, statefulLeaves));
	}

	return signing;
}
