import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
	MOCK_ACTIVITY,
	MOCK_CHAIN,
	MOCK_HELD,
	MOCK_NOW,
	MOCK_PORTFOLIO,
	MOCK_SENDING,
	MOCK_UNLISTED_ID,
} from "@/mocks/world";

import { type AccountActivity, toSendingEntry } from "../useAccountActivity";
import { ActivityView } from "./ActivityView";

const activity: AccountActivity = {
	error: false,
	hasMore: false,
	held: MOCK_HELD,
	isLoading: false,
	isLoadingMore: false,
	items: MOCK_ACTIVITY.filter(({ timestamp }) => timestamp !== null),
	onLoadMore: fn(),
	onRelease: fn(),
	pending: [
		...MOCK_SENDING.map(toSendingEntry),
		...MOCK_ACTIVITY.filter(({ timestamp }) => timestamp === null),
	],
	releasing: null,
};

const meta = {
	title: "Wallet/Activity",
	component: ActivityView,
	args: {
		activity,
		chain: MOCK_CHAIN,
		now: MOCK_NOW,
		tokens: MOCK_PORTFOLIO.tokens,
	},
} satisfies Meta<typeof ActivityView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Pending")).toBeVisible();
		await expect(canvas.getByText("Settle · dex.example.org")).toBeVisible();
		await expect(canvas.getByText("Today")).toBeVisible();
		await expect(canvas.getByText("Yesterday")).toBeVisible();
		await expect(canvas.getAllByText("PQ", { exact: true })).toHaveLength(3);
		await expect(canvas.getByText("To PQ")).toBeVisible();
	},
};

export const MoveToPq: Story = {
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByText("To PQ"));

		const sheet = within(canvasElement.ownerDocument.body);

		await expect(await sheet.findByText("Direction")).toBeVisible();
		await expect(sheet.getAllByText("To PQ")).toHaveLength(2);
	},
};

export const HeldCoins: Story = {
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByText("Pay · dapp.example.org"));
	},
};

export const ReleasingHeldCoins: Story = {
	play: async ({ args, canvasElement }) => {
		await userEvent.click(within(canvasElement).getByText("Pay · dapp.example.org"));

		const sheet = within(canvasElement.ownerDocument.body);

		await expect(await sheet.findByText("Signed, not sent")).toBeVisible();
		await expect(sheet.getByText(MOCK_UNLISTED_ID)).toBeVisible();
		await expect(sheet.getByText(/^No verified registry entry/)).toBeVisible();
		await userEvent.click(sheet.getByRole("button", { name: "Release coins" }));
		await expect(args.activity.onRelease).toHaveBeenCalledWith(MOCK_HELD[0]!.txid);
	},
};

export const Empty: Story = {
	args: { activity: { ...activity, held: [], items: [], pending: [] } },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText(/^No activity yet/)).toBeVisible();
	},
};

export const Loading: Story = {
	args: { activity: { ...activity, held: [], isLoading: true, items: [], pending: [] } },
};
