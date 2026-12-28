import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";

import {
	MOCK_LBTC_ID,
	MOCK_PORTFOLIO,
	MOCK_RECIPIENTS,
	MOCK_UNVERIFIED_ASSET,
} from "@/mocks/world";

import { MockHomeProvider } from "../../HomeContext/mock";
import { SendForm } from "./components/SendForm";
import { SendPage } from "./index";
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

export const UnknownAssetReview: Story = {
	parameters: { path: "/app/send" },
	render: () => (
		<MockHomeProvider>
			<SendPage />
		</MockHomeProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("button", { name: /L-BTC/ }));
		await userEvent.click(
			await within(document.body).findByRole("menuitemradio", {
				name: new RegExp(MOCK_UNVERIFIED_ASSET.symbol),
			}),
		);
		// Typing needs the story's frame to hold the focus, which a story opened from the sidebar lacks.
		await fireEvent.change(canvas.getByLabelText("Recipient address"), {
			target: { value: MOCK_RECIPIENTS.confidential },
		});
		await fireEvent.change(canvas.getByLabelText("Amount"), { target: { value: "1500" } });
		await userEvent.click(canvas.getByRole("button", { name: "Continue" }));

		await expect(await canvas.findByRole("heading", { name: /^Send 1500 · / })).toBeVisible();
		await expect(canvas.getByText("Unknown asset")).toBeVisible();
		await expect(canvas.getByText(MOCK_UNVERIFIED_ASSET.id)).toBeVisible();
	},
};
