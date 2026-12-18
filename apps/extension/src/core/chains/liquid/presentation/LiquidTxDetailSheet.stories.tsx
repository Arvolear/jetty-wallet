import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type {
	PortfolioViewActivity,
	PortfolioViewAsset,
} from "@/core/chains/application/PortfolioView";
import { MOCK_CHAIN, MOCK_LBTC, MOCK_UNVERIFIED_ASSET } from "@/mocks/world";
import { UiButton } from "@/ui/UiButton/base";

import { confirmedReceived, confirmedSent, pendingSent } from "./liquidStoryFixtures";
import { LiquidTxDetailSheet } from "./LiquidTxDetailSheet";

function DetailSheetHarness({
	chain,
	item,
	token,
}: {
	chain: ChainRecord;
	item: PortfolioViewActivity;
	token: PortfolioViewAsset;
}) {
	const [open, setOpen] = useState(true);

	return (
		<div className="flex size-full flex-col items-center justify-center gap-3 p-5">
			<p className="text-muted-foreground text-sm">Tap a transaction to see its detail.</p>
			<UiButton onClick={() => setOpen(true)} variant="outline">
				Open transaction
			</UiButton>
			<LiquidTxDetailSheet
				chain={chain}
				item={open ? item : null}
				onClose={() => setOpen(false)}
				token={token}
			/>
		</div>
	);
}

const NO_EXPLORER_CHAIN = { ...MOCK_CHAIN, settings: {} };

const meta = {
	title: "Components/Liquid/Transaction details",
	component: LiquidTxDetailSheet,
	render: ({ chain, item, token }) => (
		<DetailSheetHarness chain={chain} item={item ?? confirmedSent} token={token} />
	),
	args: {
		chain: MOCK_CHAIN,
		item: confirmedSent,
		onClose: () => {},
		token: MOCK_LBTC,
	},
} satisfies Meta<typeof LiquidTxDetailSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConfirmedSent: Story = {
	args: { item: confirmedSent },
};

export const ConfirmedReceived: Story = {
	args: { item: confirmedReceived },
};

export const PendingSent: Story = {
	args: { item: pendingSent },
};

export const NoExplorer: Story = {
	args: { chain: NO_EXPLORER_CHAIN, item: confirmedSent },
};

export const UnknownAsset: Story = {
	args: { item: confirmedReceived, token: MOCK_UNVERIFIED_ASSET },
};
