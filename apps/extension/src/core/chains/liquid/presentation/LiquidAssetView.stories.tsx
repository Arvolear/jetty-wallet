import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useCallback, useState } from "react";
import { expect, within } from "storybook/test";

import type { PortfolioViewActivityFeed } from "@/core/chains/application/PortfolioView";
import { MOCK_CHAIN, MOCK_LBTC, MOCK_UNVERIFIED_ASSET, MOCK_USDT } from "@/mocks/world";
import { QuickActions } from "@/routes/App/pages/Home/components/QuickActions";
import { UiScrollArea } from "@/ui/UiScrollArea";

import { LiquidAssetView } from "./LiquidAssetView";
import {
	confirmedReceived,
	confirmedSent,
	feed,
	makeLongItems,
	pendingSent,
} from "./liquidStoryFixtures";

function AssetViewFrame({ children }: { children: ReactNode }) {
	return (
		<div className="flex size-full min-h-0 flex-col">
			<UiScrollArea className="min-h-0 flex-1">
				<div className="flex flex-col gap-6 px-5 py-4">{children}</div>
			</UiScrollArea>
		</div>
	);
}

const meta = {
	title: "Components/Liquid/Asset view",
	component: LiquidAssetView,
	render: (args) => (
		<AssetViewFrame>
			<LiquidAssetView {...args} />
		</AssetViewFrame>
	),
	args: {
		actions: <QuickActions assetId={MOCK_LBTC.id} />,
		activity: feed([confirmedSent, confirmedReceived]),
		chain: MOCK_CHAIN,
		token: MOCK_LBTC,
	},
} satisfies Meta<typeof LiquidAssetView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Native: Story = {
	args: {
		activity: feed([confirmedSent, confirmedReceived]),
		token: MOCK_LBTC,
	},
};

export const IssuedAsset: Story = {
	args: {
		activity: feed([confirmedReceived, confirmedSent]),
		token: MOCK_USDT,
	},
};

export const UnknownAsset: Story = {
	args: {
		activity: feed([confirmedReceived]),
		token: MOCK_UNVERIFIED_ASSET,
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("1,500,000")).toBeVisible();
		await expect(canvas.getByLabelText("Asset ID")).toHaveTextContent(MOCK_UNVERIFIED_ASSET.id);
		await expect(canvas.getByText(/^No verified registry entry/)).toBeVisible();
	},
};

export const WithPendingTx: Story = {
	args: {
		activity: feed([pendingSent, confirmedSent, confirmedReceived]),
		token: MOCK_LBTC,
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("PQ", { exact: true })).toBeVisible();
	},
};

export const EmptyActivity: Story = {
	args: {
		activity: feed([]),
		token: MOCK_LBTC,
	},
};

export const LoadingActivity: Story = {
	args: {
		activity: feed([], { isLoading: true }),
		token: MOCK_LBTC,
	},
};

export const ActivityError: Story = {
	args: {
		activity: feed([], { error: true }),
		token: MOCK_LBTC,
	},
};

const LONG_LIST_MAX = 100;
const LONG_LIST_PAGE = 25;

function LongHistoryHarness() {
	const [items, setItems] = useState(() => makeLongItems(50));
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const hasMore = items.length < LONG_LIST_MAX;

	const onLoadMore = useCallback(() => {
		setIsLoadingMore(true);
		window.setTimeout(() => {
			setItems((prev) => [...prev, ...makeLongItems(LONG_LIST_PAGE, prev.length)]);
			setIsLoadingMore(false);
		}, 500);
	}, []);

	const activity: PortfolioViewActivityFeed = {
		error: false,
		hasMore,
		isLoading: false,
		isLoadingMore,
		items,
		onLoadMore,
	};

	return (
		<AssetViewFrame>
			<LiquidAssetView
				actions={<QuickActions assetId={MOCK_LBTC.id} />}
				activity={activity}
				chain={MOCK_CHAIN}
				token={MOCK_LBTC}
			/>
		</AssetViewFrame>
	);
}

export const LongHistory: Story = {
	render: () => <LongHistoryHarness />,
};
