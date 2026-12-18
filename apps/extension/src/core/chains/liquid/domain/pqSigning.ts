import type { TransactionDraft } from "@jetty/tx-manifest";

import type { LiquidPqSigning } from "./LiquidRpc";

/** The PQ inputs of a spend sign stateful in order while leaves remain, then stateless. */
export function pqSigningAt(position: number, statefulLeaves: number): LiquidPqSigning {
	return position < statefulLeaves ? "stateful" : "stateless";
}

/** How each wallet input of a PQ draft signs, by input index. */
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
