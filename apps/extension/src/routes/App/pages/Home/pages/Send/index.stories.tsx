import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { SendForm } from "./components/SendForm";
import type { SendableAsset } from "./model";

const LBTC: SendableAsset = {
	amount: 152_000_000n,
	decimals: 8,
	from: "descriptor",
	isNative: true,
	key: "descriptor:6f0279e9ed041c3d710a9f57d0c02928416460c4b722ae3457a11eec381c526d",
	name: "Liquid Bitcoin",
	rawAssetId: "6f0279e9ed041c3d710a9f57d0c02928416460c4b722ae3457a11eec381c526d",
	symbol: "L-BTC",
};

const PQ_LBTC: SendableAsset = {
	...LBTC,
	amount: 15_000_000n,
	from: "pq",
	key: `pq:${LBTC.rawAssetId}`,
};

const USDT: SendableAsset = {
	amount: 4_200_000n,
	decimals: 8,
	from: "descriptor",
	isNative: false,
	key: "descriptor:ce091c998b83c78bb71a632313ba3760f1763d9cfcffae02258ffa9865a37bd2",
	name: "Tether USD",
	rawAssetId: "ce091c998b83c78bb71a632313ba3760f1763d9cfcffae02258ffa9865a37bd2",
	symbol: "USDt",
};

const meta = {
	title: "Wallet/Send",
	component: SendForm,
	args: {
		amount: "",
		assets: [LBTC, USDT],
		canContinue: false,
		error: null,
		isEstimatingMax: false,
		isPreparing: false,
		maxDisabled: false,
		onAmountChange: fn(),
		onContinue: fn(),
		onMax: fn(),
		onRecipientChange: fn(),
		onSelectAsset: fn(),
		recipient: "",
		selectedAsset: LBTC,
	},
} satisfies Meta<typeof SendForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = {
	args: {
		amount: "0.5",
		canContinue: true,
		recipient:
			"tlq1qqf8er278e6nyvuwtgf39e6ewvdcnjupn9a86rzpx655y5lhkt0walu3djf9cklkxd3ryld97hu8h3xepw7sh2rlu7q45dcew5h3k0vjw29m4x7c8a",
	},
	play: async ({ args, canvasElement }) => {
		await userEvent.type(within(canvasElement).getByLabelText("Recipient address"), "{Enter}");
		await expect(args.onContinue).toHaveBeenCalled();
	},
};

export const SingleAsset: Story = {
	args: {
		assets: [LBTC],
	},
};

export const PqAsset: Story = {
	args: {
		assets: [LBTC, USDT, PQ_LBTC],
		selectedAsset: PQ_LBTC,
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("PQ")).toBeVisible();
		await expect(canvas.getByText("Balance: 0.15")).toBeVisible();
	},
};
