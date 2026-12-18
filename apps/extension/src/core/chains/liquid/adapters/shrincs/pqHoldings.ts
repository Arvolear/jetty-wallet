import { STATEFUL_LEAVES } from "@jetty/shrincs";

import { shrincsFingerprint } from "@/core/key-manager/shrincs/shrincsKey";

import type {
	LiquidPqScript,
	LiquidUtxoSnapshot,
	LiquidWalletAccount,
	ResolveLiquidWalletAccountInput,
} from "../../application/backends/LiquidWalletBackend";
import type { LiquidPqReviewWallet } from "../../application/methods/processConfidentialTransaction";
import { fetchPqTransactions } from "../lwk/sync-worker/fetchPqTransactions";
import { type PqTransaction, readPqWallet } from "../lwk/sync-worker/readPqWallet";
import { sentTransactions } from "../lwk/wallet/sentTransactions";
import { withAccountMnemonic } from "../lwk/wallet/withAccountMnemonic";
import { readPqScript } from "./revealPqAddress";

type PqHoldings = { coins: LiquidUtxoSnapshot[]; statefulLeaves: number };

// One descriptor, one mnemonic, so one fingerprint.
const fingerprints = new Map<string, Promise<string>>();

/** None before the PQ address is revealed. */
export async function readPqReviewWallet(
	input: ResolveLiquidWalletAccountInput,
	account: LiquidWalletAccount,
): Promise<LiquidPqReviewWallet | undefined> {
	const pq = readPqScript(input);

	if (!pq) return undefined;

	const { coins, statefulLeaves } = await readPqHoldings(
		input,
		account,
		pq,
		await accountFingerprint(input, account),
	);

	return {
		address: pq.address,
		coins,
		publicKey: pq.publicKey,
		scriptPubKey: pq.scriptPubKey,
		statefulLeaves,
	};
}

export async function readPqHoldings(
	input: ResolveLiquidWalletAccountInput,
	account: LiquidWalletAccount,
	pq: LiquidPqScript,
	fingerprint: string,
): Promise<PqHoldings> {
	const transactions = await fetchPqTransactions(input.chain, pq.address);
	const seen = new Set(transactions.map(({ txid }) => txid));
	const held = sentTransactions
		.pqUnseen(account, seen)
		.map((sent): PqTransaction => ({ ...sent, height: null, timestamp: null }));
	const shrincs = input.keyManagerState.shrincs;
	const nextLeaf = shrincs?.nextLeaves[fingerprint] ?? 0;
	const stateful = input.keySourceId && shrincs?.statefulKeySources.includes(input.keySourceId);

	return {
		coins: readPqWallet(pq, [...transactions, ...held]).utxos,
		statefulLeaves: stateful ? Math.max(0, STATEFUL_LEAVES - nextLeaf) : 0,
	};
}

export function accountFingerprint(
	input: ResolveLiquidWalletAccountInput,
	account: LiquidWalletAccount,
): Promise<string> {
	let fingerprint = fingerprints.get(account.descriptor);

	if (!fingerprint) {
		fingerprint = withAccountMnemonic(input, shrincsFingerprint).catch((error: unknown) => {
			fingerprints.delete(account.descriptor);

			throw error;
		});
		fingerprints.set(account.descriptor, fingerprint);
	}

	return fingerprint;
}
