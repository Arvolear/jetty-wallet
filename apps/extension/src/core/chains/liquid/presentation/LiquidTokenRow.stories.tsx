import type { Meta, StoryObj } from "@storybook/react-vite";

import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { MOCK_LBTC, MOCK_UNVERIFIED_ASSET, MOCK_USDT } from "@/mocks/world";

import { LiquidTokenRow } from "./LiquidTokenRow";

const longNameToken: PortfolioViewAsset = {
	...MOCK_USDT,
	name: "Wrapped Interest-Bearing Synthetic Liquid Dollar (bridged, v2)",
	symbol: "wibsLUSD",
};

const meta = {
	title: "Components/Liquid/Token row",
	component: LiquidTokenRow,
	render: (args) => (
		<div className="p-5">
			<div className="flex w-full items-center gap-3 rounded-lg px-1 py-2">
				<LiquidTokenRow {...args} />
			</div>
		</div>
	),
	args: {
		token: MOCK_LBTC,
	},
} satisfies Meta<typeof LiquidTokenRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Native: Story = {
	args: { token: MOCK_LBTC },
};

export const Issued: Story = {
	args: { token: MOCK_USDT },
};

export const UnknownAsset: Story = {
	args: { token: MOCK_UNVERIFIED_ASSET },
};

export const LongName: Story = {
	args: { token: longNameToken },
};
