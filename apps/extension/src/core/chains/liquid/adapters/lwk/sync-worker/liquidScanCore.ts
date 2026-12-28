import { logger } from "@/core/logger";

import type {
	LiquidActivityEntry,
	LiquidActivityPage,
	LiquidAssetBalance,
	LiquidWalletSnapshot,
} from "../../../application/backends/LiquidWalletBackend";
import type { LiquidChainRecord } from "../../../chains/LiquidChainRecord";
import { LIQUID_NATIVE_ASSET } from "../../../domain/LiquidAsset";
import { createLwkBlockchainClient } from "../createLwkBlockchainClient";
import { createLwkNetwork, type LwkNetwork } from "../createLwkNetwork";
import { loadLwkWasm, type LwkWasmModule } from "../loadLwkWasm";
import { readOwnedWalletUtxos, sumByAsset } from "../wallet/readOwnedWalletUtxos";
import { readWalletActivity } from "../wallet/readWalletData";
import { resolveIssuedAssetMetadata } from "../wallet/resolveAssetMetadata";
import type { AssetMetadata } from "../wallet/verifyRegistryEntry";
import { fetchPqTransactions } from "./fetchPqTransactions";
import { FreshScan, type FreshScanTiming } from "./FreshScan";
import { mergeActivity, type PqTransaction, readPqWallet } from "./readPqWallet";
import { RATE_LIMITED, TOO_SLOW } from "./scanErrors";
import { StoredWalletLogs } from "./StoredWalletLogs";
import type {
	ExpireScansInput,
	ReadActivityInput,
	ScanInput,
	ScanPqInput,
} from "./SyncWorkerClient";
import { WalletLog } from "./WalletLog";

export type LiquidScanInput = ScanInput & { id: number };

export type LiquidReadActivityInput = ReadActivityInput & { id: number };

// Without registry metadata the decimals are unknown, so amounts stay in raw units.
const UNKNOWN_ASSET_DECIMALS = 0;

const SCAN_TIMING: FreshScanTiming = {
	// A quote, a Max and the send itself follow each other within seconds, and each would scan again.
	freshMs: 30_000,
	// LWK backs off up to a minute on a rate-limited backend, past the popup's 60 s wait.
	limitMs: 40_000,
	staleMs: 60_000,
	tooSlow: () => new Error(TOO_SLOW),
};

// Past this many updates LWK merges the log into one update.
const WALLET_LOG_MERGE_THRESHOLD = 10;

const storedLogs = StoredWalletLogs.open();
const walletLogs = new Map<string, WalletLog>();
const pqScans = new Map<string, FreshScan<PqTransaction[]>>();
const pqActivityCache = new Map<string, LiquidActivityEntry[]>();

function walletLogKey(input: { chain: LiquidChainRecord; descriptor: string }): string {
	return `${backendKey(input.chain)}:${input.chain.settings.policyAsset ?? ""}:${input.descriptor}`;
}

// A scan still waiting on the old backend must not hold back the first scan after a switch.
function backendKey(chain: LiquidChainRecord): string {
	return `${chain.id}:${chain.settings.backend.url}`;
}

export async function scanUpdates(input: LiquidScanInput): Promise<Uint8Array[]> {
	const { log } = await syncedLog(input);

	return log.updates;
}

/**
 * A broadcast changes the account's regular and PQ coins, so their next scans read the backend again.
 * The PQ address is not known here, so every PQ history on the chain expires.
 */
export function expireScans(input: ExpireScansInput): void {
	walletLogs.get(walletLogKey(input))?.expire();

	for (const [key, scan] of pqScans) {
		if (key.startsWith(`${backendKey(input.chain)}:`)) scan.expire();
	}
}

/** A removed account leaves no wallet history behind, in memory or on disk. */
export async function forgetScans(): Promise<void> {
	for (const log of walletLogs.values()) log.forget();

	walletLogs.clear();
	pqScans.clear();
	pqActivityCache.clear();
	await storedLogs?.clear();
}

export function scanPq(input: ScanPqInput): Promise<PqTransaction[]> {
	const key = `${backendKey(input.chain)}:${input.address}`;
	let scan = pqScans.get(key);

	if (!scan) {
		scan = new FreshScan(SCAN_TIMING);
		pqScans.set(key, scan);
	}

	return scan.run(() => fetchPqTransactions(input.chain, input.address), input);
}

export async function scanAndRead(input: LiquidScanInput): Promise<LiquidWalletSnapshot> {
	const scanStartedAt = Date.now();
	const { lwk, log, logKey, network } = await syncedLog(input);
	const { wollet } = log;

	const pqWallet = input.pq
		? readPqWallet(
				input.pq,
				await scanPq({ address: input.pq.address, chain: input.chain, force: input.force }),
			)
		: { activity: [], utxos: [] };

	// The account may be removed during the scan.
	if (walletLogs.get(logKey) === log) pqActivityCache.set(logKey, pqWallet.activity);

	const utxos = [...readOwnedWalletUtxos(wollet), ...pqWallet.utxos];
	const rawPolicyAssetId = network.policyAsset().toString();
	const assets = await buildAssetBalances(lwk, network, sumByAsset(utxos), rawPolicyAssetId);

	logger.debug("[liquid-sync] scanAndRead done", {
		assetCount: assets.length,
		id: input.id,
		ms: Date.now() - scanStartedAt,
		utxoCount: utxos.length,
	});

	return { assets, utxos };
}

export function readActivity(input: LiquidReadActivityInput): LiquidActivityPage {
	const logKey = walletLogKey(input);
	const log = walletLogs.get(logKey);

	if (!log) return { items: [], nextCursor: null };

	const all = mergeActivity(
		readWalletActivity(log.wollet, input.rawAssetId),
		pqActivityCache.get(logKey) ?? [],
		input.rawAssetId,
	);
	const offset = parseActivityCursor(input.cursor);
	const items = all.slice(offset, offset + input.limit);
	const nextOffset = offset + items.length;

	return { items, nextCursor: nextOffset < all.length ? String(nextOffset) : null };
}

function parseActivityCursor(cursor: string | null): number {
	if (cursor === null) return 0;

	const parsed = Number.parseInt(cursor, 10);

	return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

async function syncedLog(input: LiquidScanInput) {
	const lwk = await loadLwkWasm();
	const network = createLwkNetwork(lwk, input.chain);
	const logKey = walletLogKey(input);
	let log = walletLogs.get(logKey);

	if (!log) {
		log = new WalletLog(
			(store) =>
				new lwk.WolletBuilder(network, new lwk.WolletDescriptor(input.descriptor))
					.withExperimentalStore(store)
					.withMergeThreshold(WALLET_LOG_MERGE_THRESHOLD)
					.build(),
			{ storage: storedLogs?.forLog(lwk, logKey, input.descriptor), timing: SCAN_TIMING },
		);
		walletLogs.set(logKey, log);
	}

	await log.sync(async (wollet) => {
		const client = createLwkBlockchainClient(lwk, input.chain, network);
		const scanStartedAt = Date.now();

		logger.debug("[liquid-sync] fullScan…", { chainId: input.chain.id, id: input.id });

		try {
			const update = await client.fullScan(wollet);

			logger.debug("[liquid-sync] fullScan done", {
				hasUpdate: Boolean(update),
				id: input.id,
				ms: Date.now() - scanStartedAt,
			});

			return update;
		} catch (error) {
			// LWK's error reaches here as text, so only the wording tells a rate limit apart.
			throw String(error).includes("rate limited") ? new Error(RATE_LIMITED) : error;
		} finally {
			client.free();
		}
	}, input);

	return { lwk, log, logKey, network };
}

async function buildAssetBalances(
	lwk: LwkWasmModule,
	network: LwkNetwork,
	balances: Map<string, bigint>,
	rawPolicyAssetId: string,
): Promise<LiquidAssetBalance[]> {
	const issuedRawAssetIds = [...balances.keys()].filter(
		(rawAssetId) => rawAssetId !== rawPolicyAssetId,
	);
	const metadata = await resolveIssuedAssetMetadata(lwk, network, issuedRawAssetIds);

	const assets = [...balances].map(([rawAssetId, sats]) =>
		toAssetBalance(rawAssetId, sats, rawPolicyAssetId, metadata.get(rawAssetId)),
	);

	if (!assets.some((asset) => asset.isNative)) {
		assets.push(toAssetBalance(rawPolicyAssetId, 0n, rawPolicyAssetId, undefined));
	}

	return assets.toSorted((a, b) => {
		if (a.isNative !== b.isNative) return a.isNative ? -1 : 1;

		const diff = BigInt(b.amountSats) - BigInt(a.amountSats);

		return diff > 0n ? 1 : diff < 0n ? -1 : 0;
	});
}

function toAssetBalance(
	rawAssetId: string,
	sats: bigint,
	rawPolicyAssetId: string,
	metadata: AssetMetadata | undefined,
): LiquidAssetBalance {
	const isNative = rawAssetId === rawPolicyAssetId;
	const label = `${rawAssetId.slice(0, 4)}…${rawAssetId.slice(-4)}`;

	if (isNative) {
		return {
			amountSats: sats.toString(),
			decimals: LIQUID_NATIVE_ASSET.decimals,
			isNative,
			metadata: { isNative, issuerDomain: null, verified: true },
			name: LIQUID_NATIVE_ASSET.name,
			rawAssetId,
			symbol: LIQUID_NATIVE_ASSET.symbol,
		};
	}

	return {
		amountSats: sats.toString(),
		decimals: metadata?.decimals ?? UNKNOWN_ASSET_DECIMALS,
		isNative,
		metadata: {
			isNative,
			issuerDomain: metadata?.issuerDomain ?? null,
			verified: metadata !== undefined,
		},
		name: metadata?.name ?? "Unknown asset",
		rawAssetId,
		symbol: metadata?.symbol ?? label,
	};
}
