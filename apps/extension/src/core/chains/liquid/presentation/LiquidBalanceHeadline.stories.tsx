import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_NATIVE } from "@/mocks/world";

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
		native: MOCK_NATIVE,
	},
} satisfies Meta<typeof LiquidBalanceHeadline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Amount: Story = {};

export const Precise: Story = {
	args: { native: { ...MOCK_NATIVE, amount: 123_456_789n } },
};

export const Million: Story = {
	args: { native: { ...MOCK_NATIVE, amount: 100_000_000_000_000n } },
};

export const MillionPrecise: Story = {
	args: { native: { ...MOCK_NATIVE, amount: 100_000_012_345_678n } },
};

export const OneSat: Story = {
	args: { native: { ...MOCK_NATIVE, amount: 1n } },
};
