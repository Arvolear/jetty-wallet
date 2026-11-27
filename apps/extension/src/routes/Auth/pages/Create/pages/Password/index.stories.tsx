import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AuthCreateProvider } from "../../index";
import { AuthCreatePasswordPage } from "./index";

const SAMPLE_SEED_MATERIAL = "9f8c1d4e-2b7a-4c3f-8e1d-6a5b4c3d2e1f-jetty-root-key";
const CREATE_ERROR = "Could not create the wallet. Please try again.";

async function fillPasswords(canvasElement: HTMLElement, password: string, confirm: string) {
	const canvas = within(canvasElement);

	await userEvent.type(canvas.getByPlaceholderText("Enter password"), password);
	await userEvent.type(canvas.getByPlaceholderText("Confirm password"), confirm);
	await userEvent.tab();
}

const meta = {
	title: "Onboarding/Step 2 Password",
	component: AuthCreatePasswordPage,
	decorators: [
		(Story) => (
			<AuthCreateProvider initialSeedMaterial={SAMPLE_SEED_MATERIAL}>
				<Story />
			</AuthCreateProvider>
		),
	],
} satisfies Meta<typeof AuthCreatePasswordPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Valid: Story = {
	play: async ({ canvasElement }) => {
		await fillPasswords(canvasElement, "super-secret-pass", "super-secret-pass");

		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: /continue/i })).toBeEnabled();
	},
};

export const Mismatch: Story = {
	play: async ({ canvasElement }) => {
		await fillPasswords(canvasElement, "super-secret-pass", "different-pass");

		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Passwords don't match")).toBeInTheDocument();
	},
};

export const TooShort: Story = {
	play: async ({ canvasElement }) => {
		await fillPasswords(canvasElement, "short", "short");

		const canvas = within(canvasElement);
		await expect(canvas.getByPlaceholderText("Enter password")).toHaveAttribute(
			"aria-invalid",
			"true",
		);
	},
};

export const Submitting: Story = {
	parameters: { vault: { behavior: "pending" } },
	play: async ({ canvasElement }) => {
		await fillPasswords(canvasElement, "super-secret-pass", "super-secret-pass");

		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /continue/i }));
		await expect(await canvas.findByRole("button", { name: /creating/i })).toBeDisabled();
	},
};

export const SubmitError: Story = {
	parameters: { vault: { behavior: "error", errorMessage: CREATE_ERROR } },
	play: async ({ canvasElement }) => {
		await fillPasswords(canvasElement, "super-secret-pass", "super-secret-pass");

		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /continue/i }));
		await waitFor(() => expect(canvas.getByText(CREATE_ERROR)).toBeInTheDocument());
	},
};
