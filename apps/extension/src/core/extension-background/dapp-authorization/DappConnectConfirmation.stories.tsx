import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { MOCK_ACCOUNT_GROUP, MOCK_ACCOUNT_GROUPS, MOCK_CHAIN } from "@/mocks/world";

import { DappConnectConfirmation } from "./DappConnectConfirmation";

const methods = [
	"getAddress",
	"getBalance",
	"getUTXOs",
	"getWalletDescriptor",
	"getIdentityPublicKey",
	"signMessage",
	"signPset",
	"sendTransfer",
	"signIdentity",
];

const meta = {
	title: "Dapp requests/Connect",
	component: DappConnectConfirmation,
	args: {
		data: {
			accounts: MOCK_ACCOUNT_GROUPS.map(({ id, name }, index) => ({
				id,
				isConnected: index === 1,
				isCurrent: id === MOCK_ACCOUNT_GROUP.id,
				name,
			})),
			chains: [MOCK_CHAIN.id],
			kind: "dappConnect",
			methods,
			networks: [MOCK_CHAIN.name],
			origin: "https://app.example.org",
		},
		onConfirm: fn(),
		onDecline: fn(),
	},
} satisfies Meta<typeof DappConnectConfirmation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("heading", { name: "Connect to app.example.org" })).toBeVisible();
		await expect(canvas.getByText(MOCK_CHAIN.name)).toBeVisible();
	},
};

export const NeedsAnAccount: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const [current, connected] = MOCK_ACCOUNT_GROUPS;

		await userEvent.click(canvas.getByRole("checkbox", { name: new RegExp(current!.name) }));
		await userEvent.click(canvas.getByRole("checkbox", { name: new RegExp(connected!.name) }));
		await expect(canvas.getByRole("button", { name: /^connect$/i })).toBeDisabled();
	},
};

export const GrantNothing: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("checkbox", { name: /view addresses/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /view balance/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /view coins/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /read public descriptor/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /view identity key/i }));

		await userEvent.click(canvas.getByRole("button", { name: /^connect$/i }));

		await expect(args.onConfirm).toHaveBeenCalledWith(
			expect.objectContaining({ grantedMethods: [] }),
		);
	},
};

export const GrantSubset: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		expect(canvas.queryByRole("checkbox", { name: /sign/i })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole("checkbox", { name: /view addresses/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /view coins/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /read public descriptor/i }));
		await userEvent.click(canvas.getByRole("checkbox", { name: /view identity key/i }));
		await userEvent.click(canvas.getByRole("button", { name: /^connect$/i }));

		await expect(args.onConfirm).toHaveBeenCalledWith(
			expect.objectContaining({ grantedMethods: ["getBalance"] }),
		);
	},
};
