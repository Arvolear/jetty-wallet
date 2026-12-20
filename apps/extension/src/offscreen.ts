import browser from "webextension-polyfill";

import { createInlineScanClient } from "@/core/chains/liquid/adapters/lwk/sync-worker/createInlineScanClient";
import type { SyncWorkerClient } from "@/core/chains/liquid/adapters/lwk/sync-worker/createWorkerScanClient";
import {
	isOffscreenScanMessage,
	type OffscreenScanResponse,
} from "@/core/chains/liquid/adapters/lwk/sync-worker/offscreenProtocol";
import { bytesToBase64 } from "@/helpers/base64";

let client: SyncWorkerClient | null = null;

function getScanClient(): SyncWorkerClient {
	client ??= createInlineScanClient();

	return client;
}

browser.runtime.onMessage.addListener((message) => {
	if (!isOffscreenScanMessage(message)) return undefined;

	return (async (): Promise<OffscreenScanResponse> => {
		try {
			if (message.op === "expireScans") {
				await getScanClient().expireScans(message.input);

				return { ok: true, op: "expireScans" };
			}

			if (message.op === "forgetScans") {
				await getScanClient().forgetScans();

				return { ok: true, op: "forgetScans" };
			}

			if (message.op === "scan") {
				const { updates } = await getScanClient().scan(message.input);

				return { ok: true, op: "scan", updatesBase64: updates.map(bytesToBase64) };
			}

			if (message.op === "scanPq") {
				return {
					ok: true,
					op: "scanPq",
					transactions: await getScanClient().scanPq(message.input),
				};
			}

			if (message.op === "signShrincs") {
				return {
					ok: true,
					op: "signShrincs",
					signatureHex: await getScanClient().signShrincs(message.input),
				};
			}

			if (message.op === "readActivity") {
				const page = await getScanClient().readActivity(message.input);

				return { items: page.items, nextCursor: page.nextCursor, ok: true, op: "readActivity" };
			}

			const result = await getScanClient().scanAndRead(message.input);

			return { ...result, ok: true, op: "scanAndRead" };
		} catch (error) {
			return { error: error instanceof Error ? error.message : String(error), ok: false };
		}
	})();
});
