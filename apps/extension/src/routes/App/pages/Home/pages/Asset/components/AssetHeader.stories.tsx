import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_CHAIN, MOCK_LBTC, MOCK_UNVERIFIED_ASSET, MOCK_USDT } from "@/mocks/world";

import { AssetHeader } from "./AssetHeader";

const meta = {
	title: "Components/Wallet/Asset header",
	component: AssetHeader,
	args: { chain: MOCK_CHAIN, token: MOCK_LBTC },
} satisfies Meta<typeof AssetHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Native: Story = {};

export const IssuedVerified: Story = { args: { token: MOCK_USDT } };

export const IssuedUnverified: Story = { args: { token: MOCK_UNVERIFIED_ASSET } };
