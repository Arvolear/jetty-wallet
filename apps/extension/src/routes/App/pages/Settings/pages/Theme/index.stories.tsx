import type { Meta, StoryObj } from "@storybook/react-vite";

import { ThemeView } from "./components/ThemeView";

const meta = {
	title: "Settings/Theme",
	component: ThemeView,
	args: {
		onThemeChange: () => {},
		theme: "dark",
	},
} satisfies Meta<typeof ThemeView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
