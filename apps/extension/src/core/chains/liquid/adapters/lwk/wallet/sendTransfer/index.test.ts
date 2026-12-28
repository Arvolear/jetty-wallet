// oxlint-disable no-extraneous-class -- stands in for an LWK class constructed with new
import { describe, expect, mock, test } from "bun:test";

type Recorded = { calls: string[] };

const recorded: Recorded = { calls: [] };
const FEE_SATS = 31n;

function makeBuilder() {
	const builder = {
		addExplicitRecipient(address: { isBlinded: () => boolean }, satoshi: bigint) {
			if (address.isBlinded()) {
				throw new Error("Address must be explicit");
			}

			recorded.calls.push(`explicit:${satoshi}`);

			return builder;
		},
		addLbtcRecipient(address: { isBlinded: () => boolean }, satoshi: bigint) {
			if (!address.isBlinded()) {
				throw new Error("Address must be confidential");
			}

			recorded.calls.push(`lbtc:${satoshi}`);

			return builder;
		},
		addRecipient(address: { isBlinded: () => boolean }, satoshi: bigint) {
			if (!address.isBlinded()) {
				throw new Error("Address must be confidential");
			}

			recorded.calls.push(`asset:${satoshi}`);

			return builder;
		},
		drainLbtcTo(address: { isBlinded: () => boolean }) {
			if (!address.isBlinded()) {
				throw new Error("Address must be confidential");
			}

			recorded.calls.push("sendAll");

			return builder;
		},
		drainLbtcToExplicit() {
			recorded.calls.push("sendAllExplicit");

			return builder;
		},
		drainLbtcWallet() {
			return builder;
		},
		feeRate(rate: number) {
			recorded.calls.push(`rate:${rate}`);

			return builder;
		},
		finish() {
			return {
				outputs: () => [
					{ amount: () => 5000n, scriptPubkey: () => ({ bytes: () => new Uint8Array(22) }) },
					{ amount: () => FEE_SATS, scriptPubkey: () => ({ bytes: () => new Uint8Array() }) },
				],
				extractTx: () => ({ toString: () => "tx" }),
				toString: () => "pset",
			};
		},
	};

	return builder;
}

const POLICY = "6f0279e9ed041c3d710a9f57d0c02928416460c4b722ae3457a11eec381c526d";
const CONFIDENTIAL_SATS = 60_000n;
const EXPLICIT_SATS = 40_000n;
let blinded = true;

const text = (value: string) => ({ toString: () => value });

const walletCoin = (txid: string, sats: bigint) => ({
	address: () => text("address"),
	extInt: () => 1,
	outpoint: () => ({ txid: () => text(txid), vout: () => 0 }),
	scriptPubkey: () => text("script"),
	unblinded: () => ({
		asset: () => text(POLICY),
		assetBlindingFactor: () => text("ab".repeat(32)),
		value: () => sats,
		valueBlindingFactor: () => text("cd".repeat(32)),
	}),
	wildcardIndex: () => 0,
});

const walletTransaction = (txid: string, txOut: string, outputs: unknown[]) => ({
	inputs: () => [],
	outputs: () => outputs,
	tx: () => text(`02000000000001${txOut}00000000`),
	txid: () => text(txid),
});

const CONFIDENTIAL_TX = "aa".repeat(32);
const EXPLICIT_TX = "bb".repeat(32);

mock.module("../../loadLwkWasm", () => ({
	loadLwkWasm: async () => ({
		Address: class {
			isBlinded() {
				return blinded;
			}
			isMainnet() {
				return false;
			}
			toString() {
				return blinded ? "tlq1_confidential" : "tex1_explicit";
			}
		},
		AssetId: { fromString: (id: string) => ({ id }) },
		TxBuilder: class {
			constructor() {
				return makeBuilder() as never;
			}
		},
	}),
}));

mock.module("../sentTransactions", () => ({
	sentTransactions: { broadcast: async () => "sent" },
	TransactionRefusedError: class extends Error {},
}));

mock.module("../explicitWalletCoins", () => ({
	explicitWalletCoins: () => [],
}));

const { quoteTransfer, sendTransfer } = await import("./index");

const account = {
	accountIdentifier: "acct",
	chain: {},
	chainId: "bip122:liquid-testnet",
	implementation: {
		network: {},
		signer: { sign: (pset: unknown) => pset },
		wollet: {
			change: () => ({ address: () => ({ isBlinded: () => true }) }),
			finalize: (pset: unknown) => pset,
			transactions: () => [
				walletTransaction(CONFIDENTIAL_TX, `0a${"11".repeat(32)}08${"22".repeat(32)}0000`, []),
				walletTransaction(EXPLICIT_TX, `01${POLICY}01${"00".repeat(8)}0000`, [
					{ get: () => walletCoin(EXPLICIT_TX, EXPLICIT_SATS) },
				]),
			],
			utxos: () => [walletCoin(CONFIDENTIAL_TX, CONFIDENTIAL_SATS)],
		},
	},
	policyAssetId: `bip122:liquid-testnet/asset:${POLICY}`,
	rawPolicyAssetId: POLICY,
} as never;

const TOKEN = "b".repeat(64);

async function send(
	overrides: Record<string, unknown> = {},
	rawAssetId = POLICY,
	fee?: { feeRateSatsPerKvb: number; feeSats: string },
) {
	recorded.calls = [];

	return sendTransfer(
		account,
		{ amount: "5000", recipientAddress: "irrelevant", ...overrides } as never,
		rawAssetId,
		fee,
	);
}

describe("which builder call a recipient gets", () => {
	test("a confidential recipient takes the ordinary L-BTC path", async () => {
		blinded = true;

		await expect(send()).resolves.toEqual({ txid: "sent" });
		expect(recorded.calls).toEqual(["lbtc:5000"]);
	});

	test("an explicit recipient takes the explicit path", async () => {
		blinded = false;

		await expect(send()).resolves.toEqual({ txid: "sent" });
		expect(recorded.calls).toEqual(["explicit:5000"]);
	});

	test("a confidential recipient of an issued asset keeps the ordinary asset path", async () => {
		blinded = true;

		await expect(send({}, TOKEN)).resolves.toEqual({ txid: "sent" });
		expect(recorded.calls).toEqual(["asset:5000"]);
	});

	test("an explicit recipient of an issued asset takes the same explicit path", async () => {
		blinded = false;

		await expect(send({}, TOKEN)).resolves.toEqual({ txid: "sent" });
		expect(recorded.calls).toEqual(["explicit:5000"]);
	});

	test("sending all to an explicit address keeps 1 sat confidential", async () => {
		blinded = false;
		await send({ sendAll: true });
		expect(recorded.calls).toEqual(["sendAllExplicit", "lbtc:1"]);

		blinded = true;
		await send({ sendAll: true });
		expect(recorded.calls).toEqual(["sendAll"]);
	});
});

describe("the fee shown is the fee paid", () => {
	test("a quote builds at the given rate and reads the fee output", async () => {
		blinded = true;
		recorded.calls = [];

		await expect(
			quoteTransfer(
				account,
				{ amount: "5000", recipientAddress: "irrelevant" } as never,
				POLICY,
				250,
			),
		).resolves.toEqual({ amount: "5000", feeRateSatsPerKvb: 250, feeSats: "31" });
		expect(recorded.calls).toEqual(["rate:250", "lbtc:5000"]);
	});

	test("sending all quotes both kinds of coins after the fee, less the sat an explicit address leaves", async () => {
		const held = CONFIDENTIAL_SATS + EXPLICIT_SATS;
		const quoteAll = () =>
			quoteTransfer(
				account,
				{ amount: "0", recipientAddress: "irrelevant", sendAll: true } as never,
				POLICY,
				100,
			);

		blinded = true;
		expect((await quoteAll()).amount).toBe((held - FEE_SATS).toString());

		blinded = false;
		expect((await quoteAll()).amount).toBe((held - FEE_SATS - 1n).toString());

		blinded = true;
	});

	test("a send at the reviewed fee goes through", async () => {
		await expect(
			send({}, POLICY, { feeRateSatsPerKvb: 250, feeSats: FEE_SATS.toString() }),
		).resolves.toEqual({ txid: "sent" });
		expect(recorded.calls).toEqual(["rate:250", "lbtc:5000"]);
	});

	test("a send whose fee moved since the review is refused", async () => {
		await expect(send({}, POLICY, { feeRateSatsPerKvb: 250, feeSats: "30" })).rejects.toThrow(
			"The network fee changed. Please review the transfer again.",
		);
	});
});
