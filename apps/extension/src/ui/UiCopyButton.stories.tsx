import { CheckmarkCircle02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { MOCK_ADDRESSES } from "@/mocks/world";
import { cn } from "@/theme/utils";

import { UiCopyButton } from "./UiCopyButton";
import { OUTLINE_LINK } from "./UiPrimaryButton";

const meta = {
	title: "Components/UI/Copy button",
	component: UiCopyButton,
	render: (args) => (
		<div className="flex size-full items-center justify-center p-5">
			<UiCopyButton {...args} />
		</div>
	),
	args: {
		className: cn(OUTLINE_LINK, "gap-2.5"),
		value: MOCK_ADDRESSES.confidential,
	},
	argTypes: {
		children: { control: false },
	},
} satisfies Meta<typeof UiCopyButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomLabel: Story = {
	args: { label: "Copy transaction id" },
};

export const RenderChildren: Story = {
	args: {
		children: (copied: boolean) => (
			<>
				<HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} size={20} />
				{copied ? "Copied" : "Copy address"}
			</>
		),
	},
};

export const LongValue: Story = {
	args: {
		label: "Copy descriptor",
		value:
			"ct(slip77(0e95e2ee6e3e0f9d0f8b2a9f4b1c6d8e2f3a4b5c6d7e8f90a1b2c3d4e5f6071),elwpkh([73c5da0a/84h/1h/0h]xpub6BosfCnifzxcJJ1wYuntGJfF2zPJkDeG9ELNHcKNjezuea4tumswN9sH1psMdSVqCMoJC21Bv8usSeqSP4Sp1tLzW7aY59fGn9GCYzx5UT/0/*))",
	},
};
