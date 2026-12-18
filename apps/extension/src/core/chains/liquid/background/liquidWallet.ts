import type { CreateInternalRpcHandlersInput } from "@/core/extension-background/internal-rpc";

import { sentTransactions } from "../adapters/lwk/wallet/sentTransactions";
import { transactionLabels } from "../application/transactionLabels";
import type { LiquidChainGroup } from "../contract";
import type { LiquidAccounts } from "./liquidAccounts";
import { acceptPqRisk, isPqRiskAccepted } from "./pqRisk";

export function createLiquidWallet(
	{ accountRuntime }: LiquidChainGroup,
	accounts: LiquidAccounts,
): Pick<
	CreateInternalRpcHandlersInput,
	| "estimateMaxSend"
	| "getActivity"
	| "getReceiveAddress"
	| "inspectTransfer"
	| "listHeldTransactions"
	| "releaseHeldTransaction"
	| "revealPqAddress"
	| "sendTransfer"
> {
	const selectedInput = async () => (await accounts.selected()).input;

	return {
		estimateMaxSend: async (input) => accountRuntime.estimateMaxSend(await selectedInput(), input),

		async getActivity({ cursor, rawAssetId }) {
			const [page, labels] = await Promise.all([
				accountRuntime.getActivity(await selectedInput(), rawAssetId, cursor),
				transactionLabels.read(),
			]);

			return {
				...page,
				items: page.items.map((item) =>
					labels[item.txid] === undefined ? item : { ...item, label: labels[item.txid] },
				),
			};
		},

		getReceiveAddress: async () => ({
			...(await accountRuntime.getReceiveAddress(await selectedInput())),
			pqRiskAccepted: await isPqRiskAccepted(),
		}),

		inspectTransfer: async (input) => accountRuntime.inspectTransfer(await selectedInput(), input),

		async listHeldTransactions() {
			const { accountGroupId, input } = await accounts.selected();

			return sentTransactions.signedFor(input.chain, accountGroupId);
		},

		releaseHeldTransaction: async (txid) => sentTransactions.release(txid),

		async revealPqAddress() {
			await acceptPqRisk();

			return { address: await accountRuntime.revealPqAddress(await selectedInput()) };
		},

		sendTransfer: async (input) => accountRuntime.sendTransfer(await selectedInput(), input),
	};
}
