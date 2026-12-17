import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { MOCK_ADDRESSES, MOCK_CHAIN } from "@/mocks/world";

import { SIGN_MESSAGE_CONFIRMATION_KIND, SignMessageConfirmation } from "./SignMessageConfirmation";

const meta = {
	title: "Dapp requests/Sign message",
	component: SignMessageConfirmation,
	args: {
		data: {
			address: MOCK_ADDRESSES.confidential,
			kind: SIGN_MESSAGE_CONFIRMATION_KIND,
			message: "Sign in to Lending.\nNonce: 8f3a91c2\nIssued: 2026-11-15 10:42 UTC",
			network: MOCK_CHAIN.name,
			protocol: "ecdsa",
		},
		origin: "https://app.lending.example",
		onConfirm: fn(),
		onReject: fn(),
	},
} satisfies Meta<typeof SignMessageConfirmation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText(/Nonce: 8f3a91c2/)).toBeVisible();
		await expect(canvas.getByText(args.data.address)).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: /^sign$/i }));
		await expect(args.onConfirm).toHaveBeenCalled();
	},
};

export const LongMessage: Story = {
	args: {
		data: {
			address: MOCK_ADDRESSES.confidential,
			kind: SIGN_MESSAGE_CONFIRMATION_KIND,
			message: Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of the terms.`).join("\n"),
			network: MOCK_CHAIN.name,
			protocol: "ecdsa",
		},
	},
};
