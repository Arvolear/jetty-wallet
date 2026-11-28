import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppError, AppLoader } from "./AppLoader";

const meta = {
	title: "Wallet/Loader",
	component: AppLoader,
} satisfies Meta<typeof AppLoader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Failed: Story = {
	render: () => (
		<AppError title="Couldn’t load the wallet">
			Something went wrong while reading the wallet. Try again, or reopen the extension.
		</AppError>
	),
};
