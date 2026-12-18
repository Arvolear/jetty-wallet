import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { MOCK_LBTC_ID, MOCK_PORTFOLIO, MOCK_RECIPIENTS } from "@/mocks/world";

import { SendForm } from "./components/SendForm";
import { toSendableAssets } from "./model";

const ASSETS = toSendableAssets(MOCK_PORTFOLIO.tokens, MOCK_PORTFOLIO.pqHoldings);
const asset = (key: string) => ASSETS.find((candidate) => candidate.key === key)!;
const LBTC = asset(`descriptor:${MOCK_LBTC_ID}`);
const PQ_LBTC = asset(`pq:${MOCK_LBTC_ID}`);

const meta = {
	title: "Wallet/Send",
	component: SendForm,
	args: {
		amount: "",
		assets: ASSETS,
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
		recipient: MOCK_RECIPIENTS.confidential,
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
		selectedAsset: PQ_LBTC,
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("PQ")).toBeVisible();
		await expect(canvas.getByText("Balance: 0.15")).toBeVisible();
	},
};
