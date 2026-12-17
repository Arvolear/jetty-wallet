import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_ACCOUNT_GROUP, MOCK_ACCOUNT_GROUPS } from "@/mocks/world";

import { SettingsRootView } from "./components/SettingsRootView";

const meta = {
	title: "Settings/Overview",
	component: SettingsRootView,
	args: {
		accountGroups: MOCK_ACCOUNT_GROUPS,
		autoLockMinutes: 15,
		isLocking: false,
		onAutoLockChange: () => {},
		onLock: () => {},
		onSwitch: () => {},
		selectedAccountGroupId: MOCK_ACCOUNT_GROUP.id,
	},
} satisfies Meta<typeof SettingsRootView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
