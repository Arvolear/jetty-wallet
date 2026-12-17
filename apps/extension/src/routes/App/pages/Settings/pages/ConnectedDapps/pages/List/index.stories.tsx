import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_ACCOUNT_GROUP, MOCK_CONNECTED_DAPP } from "@/mocks/world";

import { ConnectedDappsListView } from "./components/ConnectedDappsListView";

const meta = {
	title: "Settings/Connected dapps/List",
	component: ConnectedDappsListView,
	args: {
		accountGroupId: MOCK_ACCOUNT_GROUP.id,
		accountName: MOCK_ACCOUNT_GROUP.name,
		dapps: [MOCK_CONNECTED_DAPP],
		isError: false,
		isLoading: false,
	},
} satisfies Meta<typeof ConnectedDappsListView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Populated: Story = {};

export const Empty: Story = { args: { dapps: [] } };

export const Loading: Story = { args: { isLoading: true } };

export const Failed: Story = { args: { isError: true } };
