import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { MOCK_CHAIN, MOCK_LBTC, MOCK_UNVERIFIED_ASSET, MOCK_USDT } from "@/mocks/world";
import { cn } from "@/theme/utils";

import { LiquidAssetAbout } from "./LiquidAssetAbout";
import { SHEET_BODY } from "./TransactionSheet";

const NO_EXPLORER_CHAIN = { ...MOCK_CHAIN, settings: {} };

const meta = {
	title: "Components/Liquid/Asset about",
	component: LiquidAssetAbout,
	render: (args) => (
		<div className={cn(SHEET_BODY, "pt-6")}>
			<LiquidAssetAbout {...args} />
		</div>
	),
	args: {
		chain: MOCK_CHAIN,
	},
} satisfies Meta<typeof LiquidAssetAbout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NativeVerified: Story = {
	args: { token: MOCK_LBTC },
};

export const IssuedVerified: Story = {
	args: { token: MOCK_USDT },
};

export const IssuedUnverified: Story = {
	args: { token: MOCK_UNVERIFIED_ASSET },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText(MOCK_UNVERIFIED_ASSET.id)).toBeVisible();
		await expect(canvas.getByText(/^No verified registry entry/)).toBeVisible();
	},
};

export const NoExplorer: Story = {
	args: { chain: NO_EXPLORER_CHAIN, token: MOCK_USDT },
};
