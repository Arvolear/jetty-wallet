import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ReceiveView } from "./components/ReceiveView";

const PQ_ADDRESS = "tex1pkx6u4q0l8y3ghn7m2p5r9w0e3c6v8b1n4m7k2j5h8g0f3d6s9a2q4w7e0r3t6y9u";

const meta = {
	title: "Wallet/Receive",
	component: ReceiveView,
	args: {
		accountName: "Account 1",
		address: "lq1qqwvvfj8m7s5k3n2p9x4d6h0tzq8r7l5c3v1b9n8m6k4j2h0g8f6d4s2a0qw8xk2",
		chainName: "Liquid",
		explicit: "tex1qxn3ufc3q78awd8nqqkmyk3sfxwmy4wgcnnrmqz",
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
		await expect(canvas.getByRole("button", { name: "Copy address" })).toBeDisabled();
		await userEvent.click(canvas.getByRole("button", { name: "Continue, understanding the risk" }));
		await expect(args.onRevealPq).toHaveBeenCalled();
	},
};

export const PqRevealed: Story = {
	args: { pq: { address: PQ_ADDRESS, status: "ready" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: "PQ" }));
		await expect(canvas.getByText(PQ_ADDRESS)).toBeVisible();
	},
};

export const PqOpensAfterAcceptedRisk: Story = {
	args: { pq: { status: "pending" } },
	play: async ({ args, canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("tab", { name: "PQ" }));
		await expect(args.onRevealPq).toHaveBeenCalled();
	},
};
