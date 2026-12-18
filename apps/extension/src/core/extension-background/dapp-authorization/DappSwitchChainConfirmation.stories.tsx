import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { MOCK_CHAIN } from "@/mocks/world";

import { DappSwitchChainConfirmation } from "./DappSwitchChainConfirmation";

const meta = {
	title: "Dapp requests/Switch network",
	component: DappSwitchChainConfirmation,
	args: {
		data: {
			chainId: MOCK_CHAIN.id,
			chainName: MOCK_CHAIN.name,
			kind: "dappSwitchChain",
			origin: "https://app.example.org",
		},
		onConfirm: fn(),
		onDecline: fn(),
	},
} satisfies Meta<typeof DappSwitchChainConfirmation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Confirms: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("button", { name: /use network/i }));

		await expect(args.onConfirm).toHaveBeenCalled();
	},
};
