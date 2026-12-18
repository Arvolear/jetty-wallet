import { STATEFUL_LEAVES } from "@jetty/shrincs";

import type {
	AccountGroupId,
	KeySourceId,
} from "@/core/accounts/application/account-registry/model/identifiers";

import type { KeyManagerState, ShrincsScript, UpdateKeyManagerState } from "../types";

/** Persists the reserved leaf before returning it. Null means sign stateless. */
export async function takeShrincsLeaf(
	update: UpdateKeyManagerState,
	keySourceId: KeySourceId,
	fingerprint: string,
): Promise<number | null> {
	let leaf: number | null = null;

	await update((state) => {
		const reserved = reserveShrincsLeaf(state, keySourceId, fingerprint);

		leaf = reserved.leaf;

		return reserved.state;
	});

	return leaf;
}

export function reserveShrincsLeaf(
	state: KeyManagerState,
	keySourceId: KeySourceId,
	fingerprint: string,
): { leaf: number | null; state: KeyManagerState } {
	const shrincs = state.shrincs;
	const leaf = shrincs?.nextLeaves[fingerprint] ?? 0;

	if (!shrincs?.statefulKeySources.includes(keySourceId) || leaf >= STATEFUL_LEAVES) {
		return { leaf: null, state };
	}

	return {
		leaf,
		state: {
			...state,
			shrincs: { ...shrincs, nextLeaves: { ...shrincs.nextLeaves, [fingerprint]: leaf + 1 } },
		},
	};
}

export function setShrincsScript(
	state: KeyManagerState,
	accountGroupId: AccountGroupId,
	chainId: string,
	script: ShrincsScript,
): KeyManagerState {
	const shrincs = state.shrincs ?? { nextLeaves: {}, scripts: {}, statefulKeySources: [] };

	return {
		...state,
		shrincs: {
			...shrincs,
			scripts: {
				...shrincs.scripts,
				[accountGroupId]: { ...shrincs.scripts[accountGroupId], [chainId]: script },
			},
		},
	};
}
