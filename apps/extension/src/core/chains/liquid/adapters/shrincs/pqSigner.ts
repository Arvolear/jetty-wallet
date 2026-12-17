import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { deriveShrincsKey } from "@/core/key-manager/shrincs/shrincsKey";
import { takeShrincsLeaf } from "@/core/key-manager/shrincs/shrincsState";
import { WALLET_RPC_ERROR_REASONS, WalletRpcInvalidParamsError } from "@/core/wallet-rpc/errors";

import type { ResolveLiquidWalletAccountInput } from "../../application/backends/LiquidWalletBackend";
import type { LiquidPqSign } from "../../application/methods/processConfidentialTransaction";
import { getSyncWorkerClient } from "../lwk/sync-worker/createSyncWorkerClient";

/**
 * Runs `use` with the account's SHRINCS key: `sign` writes each stateful leaf ahead, then signs in
 * the offscreen document. The seed is wiped once `use` settles.
 */
export async function withPqSigner<T>(
	input: ResolveLiquidWalletAccountInput,
	mnemonic: string,
	use: (signer: { fingerprint: string; sign: LiquidPqSign }) => Promise<T>,
): Promise<T> {
	const key = deriveShrincsKey(mnemonic);

	try {
		return await use({
			fingerprint: key.fingerprint,
			sign: async (stateful, sighashHex) => {
				const leaf = stateful ? await takeLeaf(input, key.fingerprint) : null;

				return hexToBytes(
					await getSyncWorkerClient().signShrincs({
						leaf,
						seedHex: bytesToHex(key.seed),
						sighashHex,
					}),
				);
			},
		});
	} finally {
		key.seed.fill(0);
	}
}

async function takeLeaf(
	input: ResolveLiquidWalletAccountInput,
	fingerprint: string,
): Promise<number> {
	const leaf =
		input.updateKeyManagerState && input.keySourceId
			? await takeShrincsLeaf(input.updateKeyManagerState, input.keySourceId, fingerprint)
			: null;

	if (leaf === null) {
		throw new WalletRpcInvalidParamsError(
			"The PQ signing state changed. Please review the transaction again.",
			undefined,
			WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
		);
	}

	return leaf;
}
