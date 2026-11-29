import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { AddAccountView } from "./components/AddAccountView";

const meta = {
	title: "Settings/Add account",
	component: AddAccountView,
	args: {
		accountTypeLabel: "Liquid",
		errors: { create: null, import: null },
		isSubmitting: false,
		onCreate: () => {},
		onImport: () => {},
	},
} satisfies Meta<typeof AddAccountView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Import: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: "Import" }));
		await expect(canvas.getByRole("button", { name: /clear phrase/i })).toBeDisabled();
	},
};

export const ImportError: Story = {
	args: {
		errors: { create: null, import: "Enter a valid 12-word recovery phrase." },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		expect(canvas.queryByText(/valid 12-word/)).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("tab", { name: "Import" }));
		await expect(canvas.getByText("Enter a valid 12-word recovery phrase.")).toBeVisible();
	},
};
