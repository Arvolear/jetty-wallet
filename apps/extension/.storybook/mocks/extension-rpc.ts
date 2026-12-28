import { accountsRpc } from "@/core/accounts/application/accounts-rpc/model/rpc";
import type {
	ActivityPage,
	GetActivityInput,
	SendTransferInput,
	TransferReview,
} from "@/core/accounts/application/accounts-rpc/model/types";
import { dappSessionsRpc } from "@/core/dapp-sessions/model";
import { MOCK_ACTIVITY, MOCK_CONNECTED_DAPP, MOCK_HELD, MOCK_LBTC_ID } from "@/mocks/world";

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
	[accountsRpc.methods.inspectTransfer]: (data): TransferReview => {
		const { amount, rawAssetId = MOCK_LBTC_ID, recipientAddress } = data as SendTransferInput;

		return {
			amount,
			assetId: rawAssetId,
			quotes: [
				{ amount, feeRateSatsPerKvb: 100, feeSats: "26", targetBlocks: 60 },
				{ amount, feeRateSatsPerKvb: 150, feeSats: "39", targetBlocks: 10 },
				{ amount, feeRateSatsPerKvb: 200, feeSats: "52", targetBlocks: 1 },
			],
			recipientAddress,
			recipientConfidential: true,
		};
	},
	[accountsRpc.methods.listHeldTransactions]: () => MOCK_HELD,
	[accountsRpc.methods.sendTransfer]: () => ({ txid: "5e".repeat(32) }),
	[dappSessionsRpc.methods.list]: () => [MOCK_CONNECTED_DAPP],
};

export function requestBackground<TResponse>(method: string, data?: unknown): Promise<TResponse> {
	const read = READS[method];

	return read
		? Promise.resolve(read(data) as TResponse)
		: Promise.reject(new Error(`requestBackground("${method}") is stubbed in Storybook.`));
}
