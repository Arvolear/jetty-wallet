import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
	MOCK_ACCOUNT_GROUP,
	MOCK_CHAIN,
	MOCK_KNOWN_ASSETS,
	MOCK_LBTC_ID,
	MOCK_RECIPIENTS,
	MOCK_UNVERIFIED_ASSET,
	MOCK_USDT_ID,
} from "@/mocks/world";

import { SendReview } from "./SendReview";
import { ShownAsset } from "./ShownAsset";

const LBTC = ShownAsset.of(MOCK_LBTC_ID, MOCK_KNOWN_ASSETS);
const USDT = ShownAsset.of(MOCK_USDT_ID, MOCK_KNOWN_ASSETS);

const meta = {
	title: "Components/Confirmation/Send review",
	component: SendReview,
	args: {
		account: MOCK_ACCOUNT_GROUP.name,
		asset: LBTC,
		error: null,
		feeAsset: LBTC,
		isSending: false,
		network: MOCK_CHAIN.name,
		onConfirm: fn(),
		onReject: fn(),
		rejectLabel: "Back",
		review: {
			quotes: [
				{ amount: "250000", feeRateSatsPerKvb: 100, feeSats: "26", targetBlocks: 60 },
				{ amount: "250000", feeRateSatsPerKvb: 150, feeSats: "39", targetBlocks: 10 },
				{ amount: "250000", feeRateSatsPerKvb: 200, feeSats: "52", targetBlocks: 1 },
			],
			recipientAddress: MOCK_RECIPIENTS.confidential,
			recipientConfidential: true,
		},
	},
} satisfies Meta<typeof SendReview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("heading", { name: "Send 0.0025 L-BTC" })).toBeVisible();
		await expect(canvas.getByText("−0.00250052")).toBeVisible();
		await userEvent.click(canvas.getByRole("radio", { name: /slow/i }));
		await expect(canvas.getByText("−0.00250026")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: /^send$/i }));
		await expect(args.onConfirm).toHaveBeenCalledWith(
			expect.objectContaining({ feeRateSatsPerKvb: 100, feeSats: "26" }),
		);
	},
};

export const TokenToExplicit: Story = {
	args: {
		asset: USDT,
		review: {
			quotes: [1, 10, 60].map((targetBlocks) => ({
				amount: "10000000000",
				feeRateSatsPerKvb: 100,
				feeSats: "33",
				targetBlocks,
			})),
			recipientAddress: MOCK_RECIPIENTS.explicit,
			recipientConfidential: false,
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Network fee", { selector: "span" })).toBeVisible();
		await expect(canvas.getByRole("note")).toHaveTextContent(/explicit/);
		await expect(canvas.getByText(USDT.id)).toBeVisible();
		await expect(canvas.getByText("tether.to")).toBeVisible();
		await expect(canvas.getByText(LBTC.id)).toBeVisible();
	},
};

export const UnknownToken: Story = {
	args: {
		asset: ShownAsset.of(MOCK_UNVERIFIED_ASSET.id, MOCK_KNOWN_ASSETS),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Unknown asset", { selector: "span" })).toBeVisible();
		await expect(canvas.getByText(MOCK_UNVERIFIED_ASSET.id)).toBeVisible();
	},
};

export const Failed: Story = {
	args: { error: "The network fee changed. Please review the transfer again." },
};

export const FromADapp: Story = {
	args: {
		account: undefined,
		origin: "https://app.lending.example",
		rejectLabel: "Reject",
		signer: `Signing with ${MOCK_ACCOUNT_GROUP.name}`,
	},
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("app.lending.example")).toBeVisible();
		await expect(canvas.getByText(`Signing with ${MOCK_ACCOUNT_GROUP.name}`)).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: /reject/i }));
		await expect(args.onReject).toHaveBeenCalled();
	},
};

export const QuietNetwork: Story = {
	args: {
		review: {
			...meta.args.review,
			quotes: meta.args.review.quotes.map((quote) => ({ ...quote, feeSats: "26" })),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getAllByText("~ 1 min")).toHaveLength(3);
	},
};

export const PqInputs: Story = {
	args: {
		isSending: true,
		review: {
			quotes: [
				{
					amount: "250000",
					feeRateSatsPerKvb: 100,
					feeSats: "1135",
					pqSigning: ["stateful", "stateless"],
					targetBlocks: 1,
				},
			],
			recipientAddress: MOCK_RECIPIENTS.confidential,
			recipientConfidential: true,
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("stateful signature")).toBeVisible();
		await expect(canvas.getByText("stateless signature")).toBeVisible();
		await expect(canvas.getByText(/two confidential coins/)).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Signing…" })).toBeDisabled();
	},
};
