import { accountsRpc } from "@/core/accounts/application/accounts-rpc/model/rpc";
import type {
	ActivityPage,
	GetActivityInput,
} from "@/core/accounts/application/accounts-rpc/model/types";
import { dappSessionsRpc } from "@/core/dapp-sessions/model";
import { MOCK_ACTIVITY, MOCK_CONNECTED_DAPP, MOCK_HELD } from "@/mocks/world";

/** The background reads stories reach, answered from the world. */
const READS: Record<string, (data: unknown) => unknown> = {
	[accountsRpc.methods.getActivity]: (data): ActivityPage => {
		const { rawAssetId } = data as GetActivityInput;

		return {
			items: MOCK_ACTIVITY.filter(({ changes }) =>
				changes.some((change) => rawAssetId === null || change.rawAssetId === rawAssetId),
			),
			nextCursor: null,
		};
	},
	[accountsRpc.methods.listHeldTransactions]: () => MOCK_HELD,
	[dappSessionsRpc.methods.list]: () => [MOCK_CONNECTED_DAPP],
};

export function requestBackground<TResponse>(method: string, data?: unknown): Promise<TResponse> {
	const read = READS[method];

	return read
		? Promise.resolve(read(data) as TResponse)
		: Promise.reject(new Error(`requestBackground("${method}") is stubbed in Storybook.`));
}
