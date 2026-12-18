import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { MOCK_UNVERIFIED_ASSET } from "@/mocks/world";

import { MockHomeProvider } from "../../HomeContext/mock";
import { OverviewPage } from "./index";

const meta = {
	title: "Wallet/Home",
	component: OverviewPage,
	decorators: [
		(Story) => (
			<MockHomeProvider>
				<Story />
			</MockHomeProvider>
		),
	],
} satisfies Meta<typeof OverviewPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("link", { name: /Activity/ })).toBeVisible();
		await expect(await canvas.findByLabelText("4 pending")).toBeVisible();
	},
};

export const UnknownAssets: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.queryByText(MOCK_UNVERIFIED_ASSET.symbol)).toBeNull();

		await userEvent.click(canvas.getByRole("button", { name: "Show unknown assets (1)" }));
		await expect(canvas.getByText(MOCK_UNVERIFIED_ASSET.symbol)).toBeVisible();

		await userEvent.click(canvas.getByRole("button", { name: "Hide unknown assets" }));
		await expect(canvas.queryByText(MOCK_UNVERIFIED_ASSET.symbol)).toBeNull();
	},
};

export const CoinViews: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const views = canvas.getByRole("radiogroup", { name: "Coins shown" });

		await userEvent.click(within(views).getByRole("radio", { name: "PQ" }));
		await expect(canvas.queryByText("USDt")).toBeNull();

		await userEvent.click(within(views).getByRole("radio", { name: "Regular" }));
		await expect(canvas.getByText("USDt")).toBeVisible();

		await userEvent.click(within(views).getByRole("radio", { name: "All" }));
	},
};
