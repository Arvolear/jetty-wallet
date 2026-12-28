import type { Provenanced, ShownConfirmation } from "@jetty/tx-manifest";

import {
	MOCK_ACCOUNT_GROUP,
	MOCK_CHAIN,
	MOCK_KNOWN_ASSETS,
	MOCK_LBTC_ID,
	MOCK_USDT_ID,
} from "@/mocks/world";

import {
	PROCESS_CT_CONFIRMATION_KIND,
	type ProcessCtConfirmationData,
	type ProcessCtSpeed,
} from "./ProcessCtConfirmation";

const brand = <T>(value: T, origin: Provenanced<T>["origin"]) =>
	({ origin, value }) as Provenanced<T>;
const computed = <T>(value: T) => brand(value, "computed");
const fromDapp = <T>(value: T) => brand(value, "dapp");
const verified = <T>(value: T) => brand(value, "verified");

const RECEIPT = "3f9a8d6c2b1e4f7a9c0d5e3b8a6f1c2d4e7b9a0c3d5f8e1b2a4c6d9f0e3c21e";
/** The reissuance token of an issuance that creates none. */
export const UNISSUED_TOKEN = "7c".repeat(32);
const FACTORY = "5b7e2c9a4d1f8e3b6a0c7d2e9f4b1a8c5d3e7f0a2b9c6d4e1f8a3b5c7d0e9d913";
const FACTORY_ADDRESS = "tex1pz4hq7m3y2kxd5r9w8c6n0f4s2a7j3l1g5v9b8t6e4d2q0p8m3d";
export const PAYEE_ADDRESS = "tex1qnz7rx5dk3y6m8qf2c4v9w0p7l5j3h8g6t4s2xa";
const CONTRACT_ADDRESS = "tex1pq9w3e5r7t9y1u3i5o7p9a2s4d6f8g0h2j4k6l8z0x2c4v6b7xk2";

export const LENDING_SHOWN: ShownConfirmation = {
	account: computed(MOCK_ACCOUNT_GROUP.name),
	action: fromDapp("create_offer"),
	blindedAmounts: [],
	feeAsset: computed(MOCK_LBTC_ID),
	feeSats: computed("52"),
	inputs: [
		{
			address: verified(FACTORY_ADDRESS),
			asset: computed(FACTORY),
			kind: "program",
			name: verified("issuance_factory"),
			sats: computed("1"),
		},
		{ asset: computed(MOCK_LBTC_ID), kind: "wallet", sats: computed("1000000") },
		{ asset: computed(MOCK_LBTC_ID), kind: "wallet", sats: computed("734619") },
	],
	issuances: [
		{
			asset: computed(RECEIPT),
			index: 1,
			kind: "new",
			sats: computed("1"),
			token: computed(UNISSUED_TOKEN),
			tokenSats: computed("0"),
		},
	],
	netEffect: [
		{ asset: computed(MOCK_LBTC_ID), sats: computed("-500052") },
		{ asset: computed(RECEIPT), sats: computed("1") },
	],
	outputs: [
		{
			address: computed(CONTRACT_ADDRESS),
			asset: computed(MOCK_LBTC_ID),
			kind: "program",
			label: fromDapp("Collateral held until repayment"),
			name: computed("lending_contract"),
			sats: computed("500000"),
		},
		{
			address: verified(FACTORY_ADDRESS),
			asset: computed(FACTORY),
			kind: "program",
			name: computed("issuance_factory"),
			sats: computed("1"),
		},
		{ asset: computed(RECEIPT), kind: "wallet", sats: computed("1") },
		{
			address: fromDapp(PAYEE_ADDRESS),
			asset: computed(MOCK_LBTC_ID),
			kind: "address",
			name: fromDapp("lender_payout"),
			sats: computed("1000"),
		},
		{
			asset: computed(MOCK_LBTC_ID),
			dataBytes: 50,
			kind: "data",
			name: fromDapp("offer_record"),
			sats: computed("0"),
		},
		{ asset: computed(MOCK_LBTC_ID), kind: "change", sats: computed("1234567") },
	],
	programs: [
		{
			address: verified(FACTORY_ADDRESS),
			cmr: computed("cc".repeat(32)),
			tapleafHash: computed("1e".repeat(32)),
			utxoType: fromDapp("issuance_factory"),
			verified: computed(true),
		},
		{
			address: computed(CONTRACT_ADDRESS),
			cmr: computed("dd".repeat(32)),
			tapleafHash: computed("2f".repeat(32)),
			utxoType: fromDapp("lending_contract"),
			verified: computed(false),
		},
	],
	protocol: fromDapp("lending"),
	publishedAmounts: [
		{
			id: computed("change"),
			reason: computed(
				"the protocol does not ask for the change to be blinded, so the amount stays explicit for the next action to spend",
			),
		},
	],
	summary: fromDapp([
		{ text: "Lend out " },
		{ asset: MOCK_USDT_ID, sats: "10000000000" },
		{ text: " against " },
		{ asset: MOCK_LBTC_ID, sats: "500000" },
		{ text: " of collateral." },
	]),
};

const atFee = (feeSats: number): ShownConfirmation => ({
	...LENDING_SHOWN,
	feeSats: computed(String(feeSats)),
	netEffect: [
		{ asset: computed(MOCK_LBTC_ID), sats: computed(String(-(500_000 + feeSats))) },
		{ asset: computed(RECEIPT), sats: computed("1") },
	],
});

const REGULAR: ProcessCtSpeed[] = [
	{ shown: atFee(26), targetBlocks: 60 },
	{ shown: atFee(39), targetBlocks: 10 },
	{ shown: atFee(52), targetBlocks: 1 },
];

const PQ_SIGNING: ProcessCtSpeed["pqSigning"] = [null, "stateful", "stateless"];
const PAID_FROM_PQ: ProcessCtSpeed[] = [
	{ pqSigning: PQ_SIGNING, shown: atFee(1135), targetBlocks: 60 },
	{ pqSigning: PQ_SIGNING, shown: atFee(1703), targetBlocks: 10 },
	{ pqSigning: PQ_SIGNING, shown: atFee(2270), targetBlocks: 1 },
];

/** Only regular coins build the action: the PQ address is not revealed, or the PQ side refused. */
export const LENDING_OFFER: ProcessCtConfirmationData = {
	assets: MOCK_KNOWN_ASSETS,
	broadcast: true,
	kind: PROCESS_CT_CONFIRMATION_KIND,
	network: MOCK_CHAIN.name,
	regular: REGULAR,
};

export const LENDING_OFFER_BOTH_SIDES: ProcessCtConfirmationData = {
	...LENDING_OFFER,
	pq: PAID_FROM_PQ,
};

export const LENDING_OFFER_ONLY_PQ: ProcessCtConfirmationData = {
	assets: LENDING_OFFER.assets,
	broadcast: true,
	kind: PROCESS_CT_CONFIRMATION_KIND,
	network: MOCK_CHAIN.name,
	pq: PAID_FROM_PQ,
};

export const LENDING_OFFER_PQ_UNREAD: ProcessCtConfirmationData = {
	...LENDING_OFFER,
	pqUnread: true,
};
