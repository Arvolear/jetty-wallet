import { STATEFUL_LEAVES } from "@jetty/shrincs";

import { deriveShrincsKey } from "@/core/key-manager/shrincs/shrincsKey";

import type {
	LiquidPqScript,
	LiquidUtxoSnapshot,
	ResolveLiquidWalletAccountInput,
} from "../../application/backends/LiquidWalletBackend";
import type { LiquidPqReviewWallet } from "../../application/methods/processConfidentialTransaction";
import { fetchPqTransactions } from "../lwk/sync-worker/fetchPqTransactions";
import { type PqTransaction, readPqWallet } from "../lwk/sync-worker/readPqWallet";
import { sentTransactions } from "../lwk/wallet/sentTransactions";
import { withAccountMnemonic } from "../lwk/wallet/withAccountMnemonic";
import { readPqScript } from "./revealPqAddress";

/** The PQ coins a pending PQ transaction leaves, and the stateful leaves the account has left. */
export type PqHoldings = { coins: LiquidUtxoSnapshot[]; statefulLeaves: number };

/** What a dapp review may spend from the account's PQ address; none before the reveal. */
export async function readPqReviewWallet(
	input: ResolveLiquidWalletAccountInput,
): Promise<LiquidPqReviewWallet | undefined> {
	const pq = readPqScript(input);

	if (!pq) return undefined;

	const { coins, statefulLeaves } = await readPqHoldings(
		input,
		pq,
		await accountFingerprint(input),
	);

	return {
		address: pq.address,
		coins: coins.filter((coin) => coin.height !== null),
		publicKey: pq.publicKey,
		scriptPubKey: pq.scriptPubKey,
		statefulLeaves,
	};
}

export async function readPqHoldings(
	input: ResolveLiquidWalletAccountInput,
	pq: LiquidPqScript,
	fingerprint: string,
): Promise<PqHoldings> {
	const transactions = await fetchPqTransactions(input.chain, pq.address);
	const seen = new Set(transactions.map(({ txid }) => txid));
	const held = sentTransactions
		.pqUnseen(input.chain.id, seen)
		.map((sent): PqTransaction => ({ ...sent, height: null, timestamp: null }));
	const shrincs = input.keyManagerState.shrincs;
	const nextLeaf = shrincs?.nextLeaves[fingerprint] ?? 0;
	const stateful = input.keySourceId && shrincs?.statefulKeySources.includes(input.keySourceId);

	return {
		coins: readPqWallet(pq, [...transactions, ...held]).utxos,
		statefulLeaves: stateful ? Math.max(0, STATEFUL_LEAVES - nextLeaf) : 0,
	};
}

export async function accountFingerprint(input: ResolveLiquidWalletAccountInput): Promise<string> {
	return withAccountMnemonic(input, (mnemonic) => {
		const { fingerprint, seed } = deriveShrincsKey(mnemonic);

		seed.fill(0);

		return fingerprint;
	});
}
