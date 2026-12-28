/**
 * The one mock wallet behind Storybook. Stories, story fixtures and the Storybook mocks of
 * the background RPC and the session storage all read their wallet state here, so a field
 * added to a model is filled in once and shows on every screen. A story varies a value by
 * spreading a world value, and never defines its own chains, accounts, assets, addresses
 * or activity.
 */
import type { KnownAssets } from "@/common/Confirmation/ShownAsset";
import type { AccountGroupRecord } from "@/core/accounts/application/account-registry/model/account-group";
import type {
	ActivityEntry,
	HeldTransaction,
} from "@/core/accounts/application/accounts-rpc/model/types";
import type { PendingTransfer } from "@/core/accounts/application/pending-transfers/pendingTransfersStore";
import type { PortfolioViewAsset } from "@/core/chains/application/PortfolioView";
import { createBuiltInLiquidChains } from "@/core/chains/liquid/chains/createBuiltInLiquidChains";
import type { LiquidChainRecord } from "@/core/chains/liquid/chains/LiquidChainRecord";
import type { LiquidAssetMetadata } from "@/core/chains/liquid/domain/LiquidAsset";
import {
	LIQUID_MAINNET_CHAIN_ID,
	LIQUID_REGTEST_CHAIN_ID,
	LIQUID_TESTNET_CHAIN_ID,
} from "@/core/chains/liquid/domain/LiquidChain";
import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import type { Portfolio } from "@/routes/App/pages/Home/HomeContext/hooks/usePortfolio";
import { knownAssets, toSendableAssets } from "@/routes/App/pages/Home/pages/Send/model";

/** The app's own built-in chains, in its order. */
export const MOCK_CHAINS: LiquidChainRecord[] = [...createBuiltInLiquidChains()];

const builtIn = (id: string) => MOCK_CHAINS.find((chain) => chain.id === id)!;
export const MOCK_MAINNET_CHAIN = builtIn(LIQUID_MAINNET_CHAIN_ID);
/** The selected chain. MOCK_LBTC_ID is the policy asset. */
export const MOCK_CHAIN = builtIn(LIQUID_TESTNET_CHAIN_ID);
export const MOCK_REGTEST_CHAIN = builtIn(LIQUID_REGTEST_CHAIN_ID);

const account = (
	number: number,
	name: string,
	walletId: AccountGroupRecord["walletId"],
	metadata?: AccountGroupRecord["metadata"],
): AccountGroupRecord => ({
	chainAccountIds: [`chain-account:${number}`],
	createdAt: 0,
	id: `account-group:${number}`,
	kind: "multichain",
	metadata,
	name,
	updatedAt: 0,
	walletId,
});

/** The first account is selected. The third comes from an imported phrase. */
export const MOCK_ACCOUNT_GROUPS: AccountGroupRecord[] = [
	account(1, "Account 1", "wallet:1"),
	account(2, "Trading", "wallet:1"),
	account(3, "Cold storage", "wallet:2", { imported: true }),
];

export const MOCK_ACCOUNT_GROUP: AccountGroupRecord = MOCK_ACCOUNT_GROUPS[0]!;

/** The selected account's own addresses. */
export const MOCK_ADDRESSES = {
	confidential:
		"tlq1qq2xvpcvfup5j8zscjq05u2wxxjcyewk7979f3mmz5l7uw5pqmx6xf5xy50hsn6vhkm5euwt72x878eq6zxx2z58hd7zrsg9qn",
	explicit: "tex1qxn3ufc3q78awd8nqqkmyk3sfxwmy4wgcnnrmqz",
	pq: "tex1pkx6u4q0l8y3ghn7m2p5r9w0e3c6v8b1n4m7k2j5h8g0f3d6s9a2q4w7e0r3t6y9u",
};

/** Someone else's addresses, to send to. */
export const MOCK_RECIPIENTS = {
	confidential:
		"tlq1qqf8er278e6nyvuwtgf39e6ewvdcnjupn9a86rzpx655y5lhkt0walu3djf9cklkxd3ryld97hu8h3xepw7sh2rlu7q45dcew5h3k0vjw29m4x7c8a",
	explicit: "tex1qjv2q5p8cyl7m3dc5ghwkdw0z3v2rqv3yfm4gz8",
};

export const MOCK_LBTC_ID = "144c654344aa716d6f3abcc1ca90e5641e4e2a7f633bc09fe3baf64585819a49";
export const MOCK_USDT_ID = "ce091c998b83c78bb71a632313ba3760f1763d9cfcffae02258ffa9865a37bd2";
/** An asset the activity moves that the portfolio does not list. */
export const MOCK_UNLISTED_ID = "cd".repeat(32);

export const MOCK_LBTC: PortfolioViewAsset = {
	amount: 245_000_000n,
	decimals: 8,
	id: MOCK_LBTC_ID,
	metadata: { isNative: true, issuerDomain: null, verified: true } satisfies LiquidAssetMetadata,
	name: "Liquid Bitcoin",
	symbol: "L-BTC",
};

export const MOCK_USDT: PortfolioViewAsset = {
	amount: 42_210_000_000n,
	decimals: 8,
	id: MOCK_USDT_ID,
	metadata: {
		isNative: false,
		issuerDomain: "tether.to",
		verified: true,
	} satisfies LiquidAssetMetadata,
	name: "Tether USD",
	symbol: "USDt",
};

/** An asset without a registry entry. */
export const MOCK_UNVERIFIED_ASSET: PortfolioViewAsset = {
	amount: 1_500_000n,
	decimals: 0,
	id: "9a8b7c6d5e4fa1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f607183f2c",
	metadata: { isNative: false, issuerDomain: null, verified: false } satisfies LiquidAssetMetadata,
	name: "Unknown asset",
	symbol: "9a8b…3f2c",
};

/** The balance headline: the policy asset. */
export const MOCK_NATIVE = {
	amount: MOCK_LBTC.amount,
	decimals: MOCK_LBTC.decimals,
	id: MOCK_LBTC.id,
	symbol: MOCK_LBTC.symbol,
};

export const MOCK_PORTFOLIO: Portfolio = {
	error: null,
	isLoading: false,
	isSyncing: false,
	native: MOCK_NATIVE,
	pqHoldings: { [MOCK_LBTC_ID]: 15_000_000n },
	syncedAt: Date.now() - 120_000,
	tokens: [MOCK_LBTC, MOCK_USDT, MOCK_UNVERIFIED_ASSET],
};

/** What the confirmations know about the portfolio: its verified assets. */
export const MOCK_KNOWN_ASSETS: KnownAssets = knownAssets(
	...toSendableAssets(MOCK_PORTFOLIO.tokens, {}),
);

/** The clock the activity is dated against: 15:00 local time. */
export const MOCK_NOW = new Date(2026, 10, 19, 15, 0).getTime();

const hoursAgo = (hours: number) => (MOCK_NOW - hours * 3_600_000) / 1000;

/**
 * The selected account's synced history, newest first, as the background serves it.
 * A null timestamp is a transaction not yet confirmed.
 */
export const MOCK_ACTIVITY: ActivityEntry[] = [
	{
		changes: [{ amountSats: "-500000", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "250",
		pq: true,
		timestamp: null,
		txid: "dd".repeat(32),
	},
	{
		changes: [{ amountSats: "-1200", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "200",
		label: { action: "Fund", origin: "https://will.example.org" },
		pq: false,
		timestamp: null,
		txid: "d1".repeat(32),
	},
	{
		changes: [
			{ amountSats: "-1300", rawAssetId: MOCK_LBTC_ID },
			{ amountSats: "500000000", rawAssetId: MOCK_USDT_ID },
		],
		feeSats: "300",
		label: { action: "Settle", origin: "https://dex.example.org" },
		pq: false,
		timestamp: hoursAgo(2),
		txid: "c1".repeat(32),
	},
	{
		changes: [
			{ amountSats: "-10", rawAssetId: MOCK_LBTC_ID },
			{ amountSats: "-5", rawAssetId: MOCK_UNLISTED_ID },
		],
		feeSats: "10",
		pq: false,
		timestamp: hoursAgo(3),
		txid: "c4".repeat(32),
	},
	{
		changes: [{ amountSats: "-3000000", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "500",
		pq: true,
		timestamp: hoursAgo(26),
		txid: "c2".repeat(32),
	},
	{
		changes: [{ amountSats: "-300", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "300",
		move: { amounts: [{ amountSats: "18000000", rawAssetId: MOCK_LBTC_ID }], to: "pq" },
		pq: true,
		timestamp: hoursAgo(30),
		txid: "c5".repeat(32),
	},
	{
		changes: [{ amountSats: "24130000", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "250",
		pq: false,
		timestamp: hoursAgo(50),
		txid: "c3".repeat(32),
	},
	{
		changes: [{ amountSats: "-12500000", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "258",
		pq: false,
		timestamp: Date.UTC(2026, 4, 3) / 1000,
		txid: "d7dac82bea7d3738ba3b3b4d2eeab89dbcc0ad1d6f2a90d3f79f18721a108479",
	},
	{
		changes: [{ amountSats: "8000000", rawAssetId: MOCK_LBTC_ID }],
		feeSats: "191",
		pq: false,
		timestamp: Date.UTC(2026, 3, 28) / 1000,
		txid: "a94059e6e943633c1353e9dc247a6f6fb91e393dfdf21e5ba6185a87fc82f8c1",
	},
];

/** Sent from the popup and not in the synced history yet. */
export const MOCK_SENDING: PendingTransfer[] = [
	{
		amountSats: "2000000000",
		createdAt: MOCK_NOW - 60_000,
		pq: false,
		rawAssetId: MOCK_USDT_ID,
		txid: "e1".repeat(32),
	},
];

/** Signed for a dapp and not broadcast; their coins stay held until released. */
export const MOCK_HELD: HeldTransaction[] = [
	{
		action: "Pay",
		at: MOCK_NOW - 3 * 60_000,
		holding: [
			{ amountSats: "50000", rawAssetId: MOCK_LBTC_ID },
			{ amountSats: "21", rawAssetId: MOCK_UNLISTED_ID },
		],
		origin: "https://dapp.example.org",
		txid: "ab".repeat(32),
	},
];

/** Connected to the selected account on the selected chain. */
export const MOCK_CONNECTED_DAPP: ConnectedDappView = {
	accountGroupIds: [MOCK_ACCOUNT_GROUP.id],
	chains: [MOCK_CHAIN.id],
	connectedAt: MOCK_NOW - 30 * 86_400_000,
	events: ["accountsChanged", "bip122_walletDescriptorChanged"],
	label: "app.example.org",
	methodPolicy: {
		getAddress: true,
		getBalance: true,
		getIdentityPublicKey: false,
		getIdentitySharedKey: false,
		getUTXOs: true,
		getWalletDescriptor: false,
		processConfidentialTransaction: false,
		sendTransfer: false,
		signIdentity: false,
		signMessage: false,
		signPset: false,
	},
	methods: [
		"getAddress",
		"getBalance",
		"getUTXOs",
		"getWalletDescriptor",
		"getIdentityPublicKey",
		"signPset",
		"sendTransfer",
		"signMessage",
		"signIdentity",
		"getIdentitySharedKey",
		"processConfidentialTransaction",
	],
	sessionId: "dapp-session:1",
	url: "https://app.example.org",
};
