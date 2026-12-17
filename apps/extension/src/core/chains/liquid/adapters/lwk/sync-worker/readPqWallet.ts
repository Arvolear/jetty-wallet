import { type ParsedTxOut, parseTransaction } from "@jetty/tx-manifest";

import type {
	LiquidActivityEntry,
	LiquidPqScript,
	LiquidUtxoSnapshot,
} from "../../../application/backends/LiquidWalletBackend";

export type PqTransaction = {
	/** Null while unconfirmed. */
	height: number | null;
	hex: string;
	timestamp: number | null;
	txid: string;
};

export type PqWallet = {
	activity: LiquidActivityEntry[];
	utxos: LiquidUtxoSnapshot[];
};

type Coin = { amountSats: bigint; rawAssetId: string; txOut: string };

/** Coins and activity of a PQ script, from every transaction that pays or spends it. */
export function readPqWallet(pq: LiquidPqScript, transactions: PqTransaction[]): PqWallet {
	const parsed = transactions.map((transaction) => {
		const result = parseTransaction(transaction.hex);

		if (!result.ok) {
			throw new Error(`Could not read PQ transaction ${transaction.txid}: ${result.reason}`);
		}

		return { ...transaction, ...result.transaction };
	});
	const coins = new Map<string, Coin>();
	const spent = new Set<string>();

	for (const transaction of parsed) {
		transaction.txOuts.forEach((txOut, vout) => {
			const coin = ownCoin(pq, txOut);

			if (coin) coins.set(outpointKey(transaction.txid, vout), coin);
		});

		for (const outpoint of transaction.spent) spent.add(outpointKey(outpoint.txid, outpoint.vout));
	}

	const utxos = parsed.flatMap((transaction) =>
		transaction.txOuts.flatMap((_, vout): LiquidUtxoSnapshot[] => {
			const key = outpointKey(transaction.txid, vout);
			const coin = coins.get(key);

			if (!coin || spent.has(key)) return [];

			return [
				{
					address: pq.address,
					amountSats: coin.amountSats.toString(),
					confidential: false,
					height: transaction.height,
					lock: "pq",
					rawAssetId: coin.rawAssetId,
					scriptPubKey: pq.scriptPubKey,
					txid: transaction.txid,
					txOut: coin.txOut,
					vout,
				},
			];
		}),
	);

	const activity = parsed.flatMap((transaction): LiquidActivityEntry[] => {
		const nets = new Map<string, bigint>();
		const add = (coin: Coin | undefined, sign: bigint) => {
			if (coin)
				nets.set(coin.rawAssetId, (nets.get(coin.rawAssetId) ?? 0n) + sign * coin.amountSats);
		};

		transaction.txOuts.forEach((_, vout) =>
			add(coins.get(outpointKey(transaction.txid, vout)), 1n),
		);

		for (const outpoint of transaction.spent)
			add(coins.get(outpointKey(outpoint.txid, outpoint.vout)), -1n);

		const changes = [...nets]
			.filter(([, amount]) => amount !== 0n)
			.map(([rawAssetId, amount]) => ({ amountSats: amount.toString(), rawAssetId }));

		if (changes.length === 0) return [];

		return [
			{
				changes,
				feeSats: feeOf(transaction.txOuts).toString(),
				pq: true,
				timestamp: transaction.timestamp,
				txid: transaction.txid,
			},
		];
	});

	return { activity, utxos };
}

/** Joins entries of one transaction seen by both the descriptor and the PQ script, newest first. */
export function mergeActivity(
	descriptor: LiquidActivityEntry[],
	pq: LiquidActivityEntry[],
	rawAssetId: string | null,
): LiquidActivityEntry[] {
	const byTxid = new Map(descriptor.map((entry) => [entry.txid, entry]));

	for (const entry of pq) {
		const changes = entry.changes.filter(
			(change) => rawAssetId === null || change.rawAssetId === rawAssetId,
		);

		if (changes.length === 0) continue;

		const known = byTxid.get(entry.txid);

		byTxid.set(
			entry.txid,
			known
				? { ...known, changes: sumChanges([...known.changes, ...changes]), pq: true }
				: { ...entry, changes },
		);
	}

	return [...byTxid.values()].toSorted(
		(a, b) => (b.timestamp ?? Number.POSITIVE_INFINITY) - (a.timestamp ?? Number.POSITIVE_INFINITY),
	);
}

function ownCoin(pq: LiquidPqScript, txOut: ParsedTxOut): Coin | undefined {
	if (txOut.scriptPubKeyHex !== pq.scriptPubKey || !txOut.rawAssetId || !txOut.amountSats) {
		return undefined;
	}

	return {
		amountSats: BigInt(txOut.amountSats),
		rawAssetId: txOut.rawAssetId,
		txOut: txOut.txOutHex,
	};
}

function feeOf(txOuts: ParsedTxOut[]): bigint {
	return txOuts
		.filter((txOut) => txOut.scriptPubKeyHex === "" && txOut.amountSats !== undefined)
		.reduce((sum, txOut) => sum + BigInt(txOut.amountSats ?? 0), 0n);
}

function sumChanges(changes: LiquidActivityEntry["changes"]): LiquidActivityEntry["changes"] {
	const sums = new Map<string, bigint>();

	for (const change of changes) {
		sums.set(change.rawAssetId, (sums.get(change.rawAssetId) ?? 0n) + BigInt(change.amountSats));
	}

	return [...sums]
		.filter(([, amount]) => amount !== 0n)
		.map(([rawAssetId, amount]) => ({ amountSats: amount.toString(), rawAssetId }));
}

function outpointKey(txid: string, vout: number): string {
	return `${txid}:${vout}`;
}
