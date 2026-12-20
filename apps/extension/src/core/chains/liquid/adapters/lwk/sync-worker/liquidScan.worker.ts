import { logger } from "@/core/logger";

import { signShrincs } from "../../shrincs/signShrincs";
import {
	expireScans,
	forgetScans,
	readActivity,
	scanAndRead,
	scanPq,
	scanUpdates,
} from "./liquidScanCore";
import type { SyncWorkerRequest, SyncWorkerResponse } from "./protocol";

type WorkerScope = {
	addEventListener: (
		type: "message",
		listener: (event: MessageEvent<SyncWorkerRequest>) => void,
	) => void;
	postMessage: (message: SyncWorkerResponse) => void;
};

const ctx = self as unknown as WorkerScope;

async function handle(request: SyncWorkerRequest): Promise<void> {
	try {
		if (request.op === "expireScans") {
			expireScans(request);
			ctx.postMessage({ id: request.id, ok: true, op: "expireScans" });
		} else if (request.op === "forgetScans") {
			await forgetScans();
			ctx.postMessage({ id: request.id, ok: true, op: "forgetScans" });
		} else if (request.op === "scan") {
			ctx.postMessage({
				id: request.id,
				ok: true,
				op: "scan",
				updates: await scanUpdates(request),
			});
		} else if (request.op === "scanPq") {
			ctx.postMessage({
				id: request.id,
				ok: true,
				op: "scanPq",
				transactions: await scanPq(request),
			});
		} else if (request.op === "signShrincs") {
			ctx.postMessage({
				id: request.id,
				ok: true,
				op: "signShrincs",
				signatureHex: await signShrincs(request),
			});
		} else if (request.op === "readActivity") {
			const page = readActivity(request);

			ctx.postMessage({
				id: request.id,
				items: page.items,
				nextCursor: page.nextCursor,
				ok: true,
				op: "readActivity",
			});
		} else {
			ctx.postMessage({
				id: request.id,
				ok: true,
				op: "scanAndRead",
				...(await scanAndRead(request)),
			});
		}
	} catch (error) {
		logger.error("[liquid-sync] worker error", error, { id: request.id });

		ctx.postMessage({
			id: request.id,
			ok: false,
			error: error instanceof Error ? error.message : String(error),
		});
	}
}

ctx.addEventListener("message", (event) => {
	void handle(event.data);
});
