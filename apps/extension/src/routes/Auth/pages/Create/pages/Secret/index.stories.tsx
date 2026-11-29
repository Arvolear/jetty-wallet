import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, within } from "storybook/test";

import { AuthCreateProvider } from "../../index";
import { AuthCreateSecretPage } from "./index";

const meta = {
	title: "Onboarding/Step 1 Recovery phrase",
	component: AuthCreateSecretPage,
	decorators: [
		(Story) => (
			<AuthCreateProvider>
				<Story />
			</AuthCreateProvider>
		),
	],
} satisfies Meta<typeof AuthCreateSecretPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Create: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("button", { name: /i saved the phrase/i })).toBeDisabled();
	},
};

export const Copied: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		spyOn(navigator.clipboard, "writeText").mockResolvedValue();
		await userEvent.click(canvas.getByRole("button", { name: /copy phrase/i }));
		await expect(await canvas.findByText("Phrase copied")).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: /i saved the phrase/i })).toBeEnabled();
	},
};

export const Import: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: /import/i }));
	},
};

export const ImportPasted: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(canvas.getByRole("tab", { name: /import/i }));
		await expect(canvas.getByRole("button", { name: /clear phrase/i })).toBeDisabled();
		await userEvent.click(canvas.getAllByRole("textbox")[0]);
		await userEvent.paste(
			"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
		);
		await expect(canvas.getByRole("button", { name: /continue/i })).toBeEnabled();
		await expect(canvas.getByRole("button", { name: /clear phrase/i })).toBeEnabled();
	},
};
