import { logger } from "@/core/logger";

import type {
	LiquidActivityEntry,
	LiquidActivityPage,
	LiquidAssetBalance,
	LiquidPqScript,
	LiquidWalletSnapshot,
} from "../../../application/backends/LiquidWalletBackend";
import type { LiquidChainRecord } from "../../../chains/LiquidChainRecord";
import { LIQUID_NATIVE_ASSET } from "../../../domain/LiquidAsset";
import { createLwkBlockchainClient } from "../createLwkBlockchainClient";
import { createLwkNetwork, type LwkNetwork } from "../createLwkNetwork";
import { loadLwkWasm, type LwkWasmModule } from "../loadLwkWasm";
import { readOwnedWalletUtxos, sumByAsset } from "../wallet/readOwnedWalletUtxos";
import { readWalletActivity } from "../wallet/readWalletData";
import { type AssetMetadata, resolveIssuedAssetMetadata } from "../wallet/resolveAssetMetadata";
import { fetchPqTransactions } from "./fetchPqTransactions";
import { mergeActivity, readPqWallet } from "./readPqWallet";
import { WalletLog } from "./WalletLog";

export type LiquidScanInput = {
	chain: LiquidChainRecord;
	descriptor: string;
	id: number;
	pq?: LiquidPqScript;
};

export type LiquidReadActivityInput = LiquidScanInput & {
	cursor: string | null;
	limit: number;
	rawAssetId: string | null;
};

// Without registry metadata the decimals are unknown, so amounts stay in raw units.
const UNKNOWN_ASSET_DECIMALS = 0;

const walletLogs = new Map<string, WalletLog>();
const pqActivityCache = new Map<string, LiquidActivityEntry[]>();

function walletLogKey(input: { chain: LiquidChainRecord; descriptor: string }): string {
	return `${input.chain.id}:${input.chain.settings.policyAsset ?? ""}:${input.descriptor}`;
}

export async function scanFresh(input: LiquidScanInput): Promise<Uint8Array | null> {
	const lwk = await loadLwkWasm();
	const network = createLwkNetwork(lwk, input.chain);
	const wollet = new lwk.Wollet(network, new lwk.WolletDescriptor(input.descriptor));
	const client = createLwkBlockchainClient(lwk, input.chain, network);

	logger.debug("[liquid-sync] scan (fresh) fullScan…", { chainId: input.chain.id, id: input.id });
	const scanStartedAt = Date.now();
	const update = await client.fullScan(wollet);

	logger.debug("[liquid-sync] scan (fresh) done", {
		hasUpdate: Boolean(update),
		id: input.id,
		ms: Date.now() - scanStartedAt,
	});

	const updateBytes = update ? update.serialize() : null;

	update?.free();
	client.free();
	wollet.free();

	return updateBytes;
}

export async function scanAndRead(input: LiquidScanInput): Promise<LiquidWalletSnapshot> {
	const lwk = await loadLwkWasm();
	const network = createLwkNetwork(lwk, input.chain);
	const logKey = walletLogKey(input);

	let log = walletLogs.get(logKey);

	logger.debug("[liquid-sync] scanAndRead start", {
		cachedWollet: Boolean(log),
		chainId: input.chain.id,
		id: input.id,
	});

	if (!log) {
		log = new WalletLog(lwk, new lwk.Wollet(network, new lwk.WolletDescriptor(input.descriptor)));
		walletLogs.set(logKey, log);
	}

	const { wollet } = log;

	const client = createLwkBlockchainClient(lwk, input.chain, network);

	logger.debug("[liquid-sync] fullScan…", { id: input.id });
	const scanStartedAt = Date.now();
	const update = await client.fullScan(wollet);

	logger.debug("[liquid-sync] fullScan done", {
		hasUpdate: Boolean(update),
		id: input.id,
		ms: Date.now() - scanStartedAt,
	});

	if (update) log.apply(update);

	update?.free();
	client.free();

	const pqWallet = input.pq
		? readPqWallet(input.pq, await fetchPqTransactions(input.chain, input.pq.address))
		: { activity: [], utxos: [] };

	pqActivityCache.set(logKey, pqWallet.activity);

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
	const log = walletLogs.get(walletLogKey(input));

	if (!log) return { items: [], nextCursor: null };

	const all = mergeActivity(
		readWalletActivity(log.wollet, input.rawAssetId),
		pqActivityCache.get(walletLogKey(input)) ?? [],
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
