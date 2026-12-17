import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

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
