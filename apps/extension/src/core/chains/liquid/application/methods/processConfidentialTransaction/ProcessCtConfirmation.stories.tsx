import type { ShownConfirmation } from "@jetty/tx-manifest";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { MOCK_ACCOUNT_GROUP, MOCK_CHAIN, MOCK_USDT_ID } from "@/mocks/world";

import {
	ProcessCtConfirmation,
	type ProcessCtConfirmationData,
	ProcessCtUnreadable,
} from "./ProcessCtConfirmation";
import {
	LENDING_OFFER,
	LENDING_OFFER_BOTH_SIDES,
	LENDING_OFFER_ONLY_PQ,
	LENDING_OFFER_PQ_UNREAD,
	PAYEE_ADDRESS,
	UNISSUED_TOKEN,
} from "./processCtFixtures";

const withShown = (
	data: ProcessCtConfirmationData,
	change: (shown: ShownConfirmation) => ShownConfirmation,
): ProcessCtConfirmationData =>
	data.regular
		? {
				...data,
				regular: data.regular.map((speed) => ({ ...speed, shown: change(speed.shown) })),
			}
		: data;

const meta = {
	title: "Dapp requests/Contract action",
	component: ProcessCtConfirmation,
	args: {
		data: LENDING_OFFER,
		origin: "https://app.lending.example",
		onConfirm: fn(),
		onReject: fn(),
	},
} satisfies Meta<typeof ProcessCtConfirmation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("heading", { name: "Create offer" })).toBeVisible();
		await expect(canvas.getByText("Described by the dapp")).toBeVisible();
		await expect(
			canvas.getByText("Lend out 100 USDt against 0.005 L-BTC of collateral."),
		).toBeVisible();
		await expect(canvas.getByText("−0.00500052")).toBeVisible();
		await expect(canvas.getByText("Unknown asset, raw units")).toBeVisible();
		await expect(canvas.getByText("52 sats")).toBeVisible();
		await expect(
			canvas.getByText(/^Input 2 issues a new asset: 1 .* will get minted\.$/),
		).toBeVisible();
		await userEvent.click(canvas.getByRole("radio", { name: /slow/i }));
		await expect(canvas.getByText("−0.00500026")).toBeVisible();
		await expect(canvas.getByText(`Signing with ${MOCK_ACCOUNT_GROUP.name}`)).toBeVisible();

		await expect(canvas.getAllByText("Lending contract")[0]).toBeVisible();
		await expect(canvas.getByText("This account, change")).toBeVisible();
		await expect(canvas.getByText("50 bytes")).toBeVisible();
		await expect(canvas.getByText("Not this account")).toBeVisible();
		await expect(canvas.getByText("dapp: Lender payout")).toBeVisible();
		await expect(canvas.getByText("dapp: Collateral held until repayment")).toBeVisible();
		await expect(canvas.getByText(PAYEE_ADDRESS)).toBeVisible();
		await expect(
			canvas.getByText("3f9a8d6c2b1e4f7a9c0d5e3b8a6f1c2d4e7b9a0c3d5f8e1b2a4c6d9f0e3c21e"),
		).toBeVisible();

		// Only the summary names USDt. The issuance creates no reissuance token.
		await expect(canvas.getByText(MOCK_USDT_ID)).toBeVisible();
		await expect(canvas.getByText("tether.to")).toBeVisible();
		await expect(canvas.queryByText(UNISSUED_TOKEN)).toBeNull();

		await expect(canvas.queryByRole("radiogroup", { name: "Pay from" })).toBeNull();

		await userEvent.click(canvas.getByRole("button", { name: /sign and send/i }));
		await expect(args.onConfirm).toHaveBeenCalledWith({ from: "descriptor", targetBlocks: 60 });
	},
};

export const BothSides: Story = {
	args: { data: LENDING_OFFER_BOTH_SIDES },
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("radio", { name: /regular/i })).toBeChecked();
		await expect(canvas.getByRole("radio", { name: /pq/i })).toHaveTextContent("2270 sats");
		// Only the switch's own "PQ" until the PQ side is picked.
		await expect(canvas.getAllByText("PQ")).toHaveLength(1);

		await userEvent.click(canvas.getByRole("radio", { name: /pq/i }));
		await expect(canvas.getByText("−0.0050227")).toBeVisible();
		await expect(canvas.getAllByText("PQ").length).toBeGreaterThan(2);

		await userEvent.click(canvas.getByRole("button", { name: /sign and send/i }));
		await expect(args.onConfirm).toHaveBeenCalledWith({ from: "pq", targetBlocks: 1 });
	},
};

export const OnlyPq: Story = {
	args: { data: LENDING_OFFER_ONLY_PQ },
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.queryByRole("radiogroup", { name: "Pay from" })).toBeNull();
		await expect(canvas.getByText(/paid from the PQ address/)).toBeVisible();
		await expect(canvas.getAllByText("PQ").length).toBeGreaterThan(1);
		await expect(canvas.getByText("stateful signature")).toBeVisible();
		await expect(canvas.getByText("stateless signature")).toBeVisible();

		await userEvent.click(canvas.getByRole("button", { name: /sign and send/i }));
		await expect(args.onConfirm).toHaveBeenCalledWith({ from: "pq", targetBlocks: 1 });
	},
};

export const PqUnread: Story = {
	args: { data: LENDING_OFFER_PQ_UNREAD },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.queryByRole("radiogroup", { name: "Pay from" })).toBeNull();
		await expect(canvas.getByText(/PQ address could not be read/)).toBeVisible();
	},
};

export const Reissuance: Story = {
	args: {
		data: withShown(LENDING_OFFER, (shown) => ({
			...shown,
			issuances: shown.issuances.map((issuance) => ({
				...issuance,
				kind: "reissue" as const,
				sats: { ...issuance.sats, value: "5000" },
			})),
		})),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(
			canvas.getByText(/^Input 2 reissues an asset: 5000 .* will get minted\.$/),
		).toBeVisible();
	},
};

export const SpoofedLabel: Story = {
	args: {
		data: withShown(LENDING_OFFER, (shown) => ({
			...shown,
			outputs: shown.outputs.map((row) =>
				row.kind === "address" && row.name !== undefined
					? { ...row, name: { ...row.name, value: "this_account" } }
					: row,
			),
		})),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Not this account")).toBeVisible();
		await expect(canvas.getByText("dapp: This account")).toBeVisible();
	},
};

export const HandedBackToTheDapp: Story = {
	args: { data: { ...LENDING_OFFER, broadcast: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("button", { name: /^sign$/i })).toBeVisible();
		await expect(canvas.getByText(/back to the dapp to send/)).toBeVisible();
	},
};

export const Unreadable: StoryObj<typeof ProcessCtUnreadable> = {
	render: () => (
		<ProcessCtUnreadable
			origin="https://app.lending.example"
			network={MOCK_CHAIN.name}
			onClose={fn()}
		/>
	),
};
