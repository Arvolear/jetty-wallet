import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { PQ_DAPP_NOTICE } from "@/common/PqDappNotice";
import { liquidExplorerTxUrl } from "@/core/chains/liquid/presentation/liquidExplorerTxUrl";
import { MOCK_CHAIN, MOCK_LBTC, MOCK_LBTC_ID } from "@/mocks/world";

import { ConfirmationFailure, TransactionReceipt } from "./TransactionReceipt";

const TOKEN = `3f9a${"5c".repeat(28)}c21e`;
const TXID = "7e1c4f0a9b2d83e65c0f7a41d9b3e2c8a05f6d17e3b9c2a4d80f1e6b7c3a95d2";

const meta = {
	title: "Components/Confirmation/Transaction receipt",
	component: TransactionReceipt,
	args: {
		receipt: {
			assets: { [MOCK_LBTC_ID]: { decimals: MOCK_LBTC.decimals, ticker: MOCK_LBTC.symbol } },
			changes: [
				{ amount: "-500052", asset: MOCK_LBTC_ID },
				{ amount: "1", asset: TOKEN },
			],
			explorerUrl: liquidExplorerTxUrl(MOCK_CHAIN, TXID) ?? undefined,
			fee: "52 sats",
			network: MOCK_CHAIN.name,
			txid: TXID,
		},
		origin: "https://app.lending.example",
		onDone: fn(),
	},
} satisfies Meta<typeof TransactionReceipt>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Sent: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Transaction sent")).toBeVisible();
		await expect(canvas.getByText(TXID)).toBeVisible();
		await expect(canvas.getByRole("link", { name: /view on explorer/i })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Done" }));
		await expect(args.onDone).toHaveBeenCalled();
	},
};

export const PaidFromPq: Story = {
	args: { receipt: { ...meta.args.receipt, pq: true } },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("PQ")).toBeVisible();
	},
};

export const SignedNotSent: Story = {
	args: {
		receipt: { ...meta.args.receipt, explorerUrl: undefined, txid: undefined },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Signed and returned")).toBeVisible();
		await expect(canvas.getByText(/app\.lending\.example now holds the signature/)).toBeVisible();
		await expect(canvas.queryByRole("link", { name: /view on explorer/i })).toBeNull();
	},
};

export const Failed: Story = {
	render: (args) => (
		<ConfirmationFailure
			message="Could not sign and broadcast the transaction."
			origin={args.origin}
			onClose={args.onDone}
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("The request failed")).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Close" })).toBeVisible();
		await expect(canvas.queryByText(PQ_DAPP_NOTICE)).toBeNull();
	},
};

export const FailedShortOfRegularCoins: Story = {
	render: (args) => (
		<ConfirmationFailure
			message="This account holds 0.004 L-BTC of the 0.0500018 L-BTC this action needs, fee included."
			notice={{
				asset: { decimals: 8, id: MOCK_LBTC_ID, ticker: MOCK_LBTC.symbol },
				held: "15000000",
				kind: "pq-coins",
				missing: "4600180",
			}}
			origin={args.origin}
			onClose={args.onDone}
		/>
	),
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByText(
				"The PQ address holds 0.15 L-BTC, but the dapp can't see PQ coins yet. To complete the request, send 0.0460018 L-BTC to a regular address.",
			),
		).toBeVisible();
	},
};
