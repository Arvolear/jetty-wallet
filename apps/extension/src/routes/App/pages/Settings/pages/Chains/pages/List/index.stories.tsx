import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_CHAINS } from "@/mocks/world";

import { ChainListView } from "./components/ChainListView";

const meta = {
	title: "Settings/Networks/List",
	component: ChainListView,
	args: {
		groups: [{ chains: MOCK_CHAINS, id: "liquid", name: "Liquid" }],
	},
} satisfies Meta<typeof ChainListView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
