import { bytesToHex } from "@noble/hashes/utils.js";

import type { LiquidChainRecord } from "../../../chains/LiquidChainRecord";
import type { PqTransaction } from "./readPqWallet";
import { RATE_LIMITED } from "./scanErrors";

type Seen = Omit<PqTransaction, "hex">;

type EsploraTx = {
	status: { block_height?: number; block_time?: number; confirmed: boolean };
	txid: string;
};

type WaterfallsPage = {
	txs_seen: Record<string, { block_timestamp?: number | null; height: number; txid: string }[][]>;
};

// Esplora pages confirmed history 25 transactions at a time
const ESPLORA_PAGE = 25;

// Confirmed transactions never change, so their bytes are fetched once per worker
const confirmedHex = new Map<string, string>();

export async function fetchPqTransactions(
	chain: LiquidChainRecord,
	address: string,
): Promise<PqTransaction[]> {
	const backend = chain.settings.backend;
	const seen = backend.waterfalls
		? await seenByWaterfalls(chain, address)
		: await seenByEsplora(chain, address);
	const transactions: PqTransaction[] = [];
	const queue = [...seen];
	const worker = async () => {
		for (let next = queue.shift(); next; next = queue.shift()) {
			// oxlint-disable-next-line no-await-in-loop -- each worker fetches its share in turn
			transactions.push({ ...next, hex: await rawHex(chain, next) });
		}
	};

	await Promise.all(Array.from({ length: backend.concurrency ?? 2 }, worker));

	return transactions;
}

async function seenByEsplora(chain: LiquidChainRecord, address: string): Promise<Seen[]> {
	let page = (await getJson(chain, `address/${address}/txs`)) as EsploraTx[];
	const seen = page.map(toSeen);

	for (;;) {
		const confirmed = page.filter((tx) => tx.status.confirmed);
		const last = confirmed.at(-1);

		if (confirmed.length < ESPLORA_PAGE || !last) return seen;

		// oxlint-disable-next-line no-await-in-loop -- each page names where the next starts
		page = (await getJson(chain, `address/${address}/txs/chain/${last.txid}`)) as EsploraTx[];
		seen.push(...page.map(toSeen));
	}
}

async function seenByWaterfalls(chain: LiquidChainRecord, address: string): Promise<Seen[]> {
	const seen = new Map<string, Seen>();

	for (let page = 0; ; page += 1) {
		// oxlint-disable-next-line no-await-in-loop -- pages are read until one adds nothing
		const response = (await getJson(
			chain,
			`v2/waterfalls?addresses=${address}&page=${page}`,
		)) as WaterfallsPage;
		const before = seen.size;

		for (const tx of Object.values(response.txs_seen).flat(2)) {
			seen.set(tx.txid, {
				height: tx.height > 0 ? tx.height : null,
				timestamp: tx.height > 0 ? (tx.block_timestamp ?? null) : null,
				txid: tx.txid,
			});
		}

		if (seen.size === before) return [...seen.values()];
	}
}

function toSeen(tx: EsploraTx): Seen {
	return {
		height: tx.status.confirmed ? (tx.status.block_height ?? null) : null,
		timestamp: tx.status.confirmed ? (tx.status.block_time ?? null) : null,
		txid: tx.txid,
	};
}

async function rawHex(chain: LiquidChainRecord, tx: Seen): Promise<string> {
	const cached = confirmedHex.get(tx.txid);

	if (cached) return cached;

	const response = await request(chain, `tx/${tx.txid}/raw`);
	const hex = bytesToHex(new Uint8Array(await response.arrayBuffer()));

	if (tx.height !== null) confirmedHex.set(tx.txid, hex);

	return hex;
}

async function getJson(chain: LiquidChainRecord, path: string): Promise<unknown> {
	return (await request(chain, path)).json();
}

async function request(chain: LiquidChainRecord, path: string): Promise<Response> {
	const backend = chain.settings.backend;
	const headers = new Headers({ "Cache-Control": "no-cache" });

	for (const header of backend.headers ?? []) {
		if (header.name) headers.set(header.name, header.value);
	}

	const response = await fetch(`${backend.url.replace(/\/+$/u, "")}/${path}`, {
		headers,
		...(backend.timeout ? { signal: AbortSignal.timeout(backend.timeout * 1000) } : {}),
	});

	if (response.status === 429) throw new Error(RATE_LIMITED);

	if (!response.ok) {
		throw new Error(`The Liquid backend answered ${response.status} for /${path.split("?")[0]}`);
	}

	return response;
}
