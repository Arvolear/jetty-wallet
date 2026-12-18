import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_NATIVE } from "@/mocks/world";
import { MockHomeProvider } from "@/routes/App/pages/Home/HomeContext/mock";

import { BalanceSummary } from "./BalanceSummary";

const meta = {
	title: "Components/Wallet/Balance summary",
	component: BalanceSummary,
	decorators: [
		(Story) => (
			<MockHomeProvider>
				<Story />
			</MockHomeProvider>
		),
	],
	args: {
		error: null,
		isSyncing: false,
		native: MOCK_NATIVE,
	},
} satisfies Meta<typeof BalanceSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Syncing: Story = { args: { isSyncing: true } };

export const EmptySyncing: Story = { args: { isSyncing: true, native: null } };

export const SyncError: Story = { args: { error: "Network request failed", native: null } };
