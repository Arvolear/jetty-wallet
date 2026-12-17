import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { PQ_DAPP_NOTICE } from "@/common/PqDappNotice";
import { MOCK_ACCOUNT_GROUP, MOCK_ADDRESSES, MOCK_CHAIN } from "@/mocks/world";

import { ReceiveView } from "./components/ReceiveView";

const meta = {
	title: "Wallet/Receive",
	component: ReceiveView,
	args: {
		accountName: MOCK_ACCOUNT_GROUP.name,
		address: MOCK_ADDRESSES.confidential,
		chainName: MOCK_CHAIN.name,
		explicit: MOCK_ADDRESSES.explicit,
		onRevealPq: fn(),
		pq: { status: "locked" },
	},
} satisfies Meta<typeof ReceiveView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PqLocked: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: "PQ" }));
		await expect(canvas.getByText("Experimental")).toBeVisible();
		await expect(canvas.queryByText(PQ_DAPP_NOTICE)).toBeNull();
		await expect(canvas.getByRole("button", { name: "Copy address" })).toBeDisabled();
		await userEvent.click(canvas.getByRole("button", { name: "Continue, understanding the risk" }));
		await expect(args.onRevealPq).toHaveBeenCalled();
	},
};

export const PqRevealed: Story = {
	args: { pq: { address: MOCK_ADDRESSES.pq, status: "ready" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: "PQ" }));
		await expect(canvas.getByText(MOCK_ADDRESSES.pq)).toBeVisible();
		await expect(canvas.getByText(PQ_DAPP_NOTICE)).toBeVisible();
	},
};

export const PqOpensAfterAcceptedRisk: Story = {
	args: { pq: { status: "pending" } },
	play: async ({ args, canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("tab", { name: "PQ" }));
		await expect(args.onRevealPq).toHaveBeenCalled();
	},
};
