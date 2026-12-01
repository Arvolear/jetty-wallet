import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { cn } from "@/theme/utils";

import { LiquidAssetAbout } from "./LiquidAssetAbout";
import {
	issuedUnverifiedToken,
	issuedVerifiedToken,
	mockLiquidChain,
	mockLiquidChainNoExplorer,
	nativeToken,
} from "./liquidStoryFixtures";
import { SHEET_BODY } from "./TransactionSheet";

const meta = {
	title: "Components/Liquid/Asset about",
	component: LiquidAssetAbout,
	render: (args) => (
		<div className={cn(SHEET_BODY, "pt-6")}>
			<LiquidAssetAbout {...args} />
		</div>
	),
	args: {
		chain: mockLiquidChain,
	},
} satisfies Meta<typeof LiquidAssetAbout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NativeVerified: Story = {
	args: { token: nativeToken },
};

export const IssuedVerified: Story = {
	args: { token: issuedVerifiedToken },
};

export const IssuedUnverified: Story = {
	args: { token: issuedUnverifiedToken },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText(issuedUnverifiedToken.id)).toBeVisible();
		await expect(canvas.getByText(/^No verified registry entry/)).toBeVisible();
	},
};

export const NoExplorer: Story = {
	args: { chain: mockLiquidChainNoExplorer, token: issuedVerifiedToken },
};
