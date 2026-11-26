import type { Meta, StoryObj } from "@storybook/react-vite";

import { AuthIntroPage } from "./index";

const meta = {
	title: "Onboarding/Welcome",
	component: AuthIntroPage,
} satisfies Meta<typeof AuthIntroPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
