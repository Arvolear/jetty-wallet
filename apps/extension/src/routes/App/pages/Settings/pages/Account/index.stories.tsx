import type { Meta, StoryObj } from "@storybook/react-vite";

import { AccountDetailView } from "./components/AccountDetailView";

const meta = {
	title: "Settings/Account",
	component: AccountDetailView,
	args: {
		accountGroupId: "account-group:1",
		accountName: "Account 1",
		canForgetWallet: true,
		canRemoveAccount: true,
		forgetError: null,
		isForgetting: false,
		isRemoving: false,
		onForgetWallet: () => {},
		onRemove: () => {},
		onRename: () => {},
		removeError: null,
	},
} satisfies Meta<typeof AccountDetailView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OnlyWallet: Story = {
	args: { canForgetWallet: false },
};

export const OnlyAccount: Story = {
	args: { canForgetWallet: false, canRemoveAccount: false },
};

export const RenameOpen: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Edit name" }));
	},
};

export const ForgetOpen: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Forget wallet" }));
	},
};
