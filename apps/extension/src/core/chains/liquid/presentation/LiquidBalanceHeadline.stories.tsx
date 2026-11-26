import type { Meta, StoryObj } from "@storybook/react-vite";

import { LiquidBalanceHeadline } from "./LiquidBalanceHeadline";

const meta = {
	title: "Components/Liquid/Balance headline",
	component: LiquidBalanceHeadline,
	render: (args) => (
		<div className="flex size-full items-center justify-center p-5">
			<LiquidBalanceHeadline {...args} />
		</div>
	),
	args: {
		native: { amount: 245_000_000n, decimals: 8, symbol: "L-BTC" },
	},
} satisfies Meta<typeof LiquidBalanceHeadline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Amount: Story = {};

export const Precise: Story = {
	args: { native: { amount: 123_456_789n, decimals: 8, symbol: "L-BTC" } },
};

export const Million: Story = {
	args: { native: { amount: 100_000_000_000_000n, decimals: 8, symbol: "L-BTC" } },
};

export const MillionPrecise: Story = {
	args: { native: { amount: 100_000_012_345_678n, decimals: 8, symbol: "L-BTC" } },
};

export const OneSat: Story = {
	args: { native: { amount: 1n, decimals: 8, symbol: "L-BTC" } },
};
