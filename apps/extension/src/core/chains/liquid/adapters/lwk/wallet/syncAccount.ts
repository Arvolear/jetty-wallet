import { logger } from "@/core/logger";
import {
	WALLET_RPC_ERROR_REASONS,
	WalletRpcResourceUnavailableError,
} from "@/core/wallet-rpc/errors";

import type { LiquidWalletAccount } from "../../../application/backends/LiquidWalletBackend";
import { loadLwkWasm } from "../loadLwkWasm";
import { getSyncWorkerClient } from "../sync-worker/createSyncWorkerClient";
import { WalletLog } from "../sync-worker/WalletLog";
import { getLwkImplementation } from "./getLwkImplementation";
import { RecentScans } from "./recentScans";
import { sentTransactions } from "./sentTransactions";

// A quote, a Max and the send itself follow each other within seconds, and each would scan again.
const RECENT_SCAN_MS = 15_000;
// LWK backs off up to a minute on a rate-limited backend, past the popup's 60 s wait.
const SCAN_LIMIT_MS = 40_000;

const RATE_LIMITED =
	"The Liquid backend is limiting requests. Try again in a minute, or set another backend in the network settings.";
const TOO_SLOW =
	"The Liquid backend took too long to answer, often because it is limiting requests. Try again in a minute.";

// The background builds a new wallet for each request, so the updates are shared and each wallet replays them.
const recentScans = new RecentScans<Uint8Array[]>({
	limitMs: SCAN_LIMIT_MS,
	reuseMs: RECENT_SCAN_MS,
	tooSlow: () =>
		new WalletRpcResourceUnavailableError(
			TOO_SLOW,
			undefined,
			WALLET_RPC_ERROR_REASONS.WALLET_SYNC_FAILED,
		),
});

export async function scanAccount(account: LiquidWalletAccount): Promise<void> {
	const updates = await recentScans.run(`${account.chain.id}:${account.descriptor}`, () =>
		walletUpdates(account),
	);

	WalletLog.replay(await loadLwkWasm(), updates, getLwkImplementation(account).wollet);

	await sentTransactions.applyTo(account);
}

async function walletUpdates(account: LiquidWalletAccount): Promise<Uint8Array[]> {
	try {
		const { updates } = await getSyncWorkerClient().scan({
			chain: account.chain,
			descriptor: account.descriptor,
		});

		return updates;
	} catch (error) {
		logger.error("[liquid] Failed to sync the Liquid account", error);

		// The worker passes LWK's error on as text, so only the wording tells a rate limit apart.
		throw new WalletRpcResourceUnavailableError(
			String(error).includes("rate limited")
				? RATE_LIMITED
				: "Could not sync the Liquid wallet through the configured LWK blockchain backend.",
			undefined,
			WALLET_RPC_ERROR_REASONS.WALLET_SYNC_FAILED,
		);
	}
}
