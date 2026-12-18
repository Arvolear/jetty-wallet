import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_CONNECTED_DAPP } from "@/mocks/world";

import { ConnectedDappsList } from "./ConnectedDappsList";

const meta = {
	title: "Components/Settings/Connected dapps list",
	component: ConnectedDappsList,
	args: {
		dapps: [MOCK_CONNECTED_DAPP],
		isError: false,
		isLoading: false,
		onRevoke: () => {},
		revokingKey: null,
	},
	decorators: [
		(Story) => (
			<div className="border-border w-80 rounded-lg border p-1">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof ConnectedDappsList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Populated: Story = {};

export const Empty: Story = { args: { dapps: [] } };

export const Loading: Story = { args: { isLoading: true } };

export const Failed: Story = { args: { isError: true } };

export const Revoking: Story = { args: { revokingKey: MOCK_CONNECTED_DAPP.sessionId } };
