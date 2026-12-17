import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import type { LiquidChainRecord } from "@/core/chains/liquid/chains/LiquidChainRecord";
import { LiquidChainSettings } from "@/core/chains/liquid/chains/LiquidChainSettings";
import { MOCK_CHAIN, MOCK_MAINNET_CHAIN, MOCK_REGTEST_CHAIN } from "@/mocks/world";

import { ChainItemView } from "./components/ChainItemView";

function LiquidChainStory({ initial }: { initial: LiquidChainRecord }) {
	const [chain, setChain] = useState<LiquidChainRecord>(initial);
	const removable = chain.settings.network === "regtest";

	return (
		<ChainItemView
			chainName={chain.name}
			isRemoving={false}
			isSaving={false}
			onRemove={removable ? () => {} : undefined}
			onSave={() => {}}
		>
			<LiquidChainSettings chain={chain} onChange={setChain} />
		</ChainItemView>
	);
}

const meta = {
	title: "Settings/Networks/Details",
	component: LiquidChainStory,
} satisfies Meta<typeof LiquidChainStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Liquid: Story = {
	args: { initial: MOCK_MAINNET_CHAIN },
};

export const Regtest: Story = {
	args: {
		initial: {
			...MOCK_REGTEST_CHAIN,
			settings: {
				...MOCK_REGTEST_CHAIN.settings,
				policyAsset: "5ac9f65c0efcc4775e0baec4ec03abdde22473cd3cf33c0419ca290e0751b225",
				backend: {
					url: "127.0.0.1:3000",
					headers: [{ name: "x-api-key", value: "dev-secret" }],
				},
			},
		},
	},
};

export const Waterfalls: Story = {
	args: {
		initial: {
			...MOCK_CHAIN,
			settings: {
				...MOCK_CHAIN.settings,
				backend: { ...MOCK_CHAIN.settings.backend, concurrency: 4, timeout: 30, utxoOnly: true },
			},
		},
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Advanced settings" }));
	},
};
