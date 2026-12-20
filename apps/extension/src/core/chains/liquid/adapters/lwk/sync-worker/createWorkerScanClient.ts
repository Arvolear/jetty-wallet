import { logger } from "@/core/logger";

import type {
	LiquidActivityEntry,
	LiquidAssetBalance,
	LiquidUtxoSnapshot,
} from "../../../application/backends/LiquidWalletBackend";
import type { ShrincsSignInput } from "../../shrincs/signShrincs";
import type {
	ExpireScansRequest,
	ScanPqRequest,
	ScanRequest,
	SyncWorkerRequest,
	SyncWorkerResponse,
} from "./protocol";
import type { PqTransaction } from "./readPqWallet";

export type ScanInput = Pick<ScanRequest, "chain" | "descriptor" | "force" | "pq">;
/** The ordered LWK updates that build the account's wallet from empty. */
export type ScanResult = { updates: Uint8Array[] };
export type ExpireScansInput = Pick<ExpireScansRequest, "chain" | "descriptor">;
export type ScanPqInput = Pick<ScanPqRequest, "address" | "chain">;
export type ScanAndReadResult = {
	assets: LiquidAssetBalance[];
	utxos: LiquidUtxoSnapshot[];
};

export type ReadActivityInput = ScanInput & {
	cursor: string | null;
	limit: number;
	rawAssetId: string | null;
};

export type ActivityPageResult = {
	items: LiquidActivityEntry[];
	nextCursor: string | null;
};

type SuccessResponse = Extract<SyncWorkerResponse, { ok: true }>;

export type SyncWorkerClient = {
	expireScans: (input: ExpireScansInput) => Promise<void>;
	forgetScans: () => Promise<void>;
	readActivity: (input: ReadActivityInput) => Promise<ActivityPageResult>;
	scan: (input: ScanInput) => Promise<ScanResult>;
	scanAndRead: (input: ScanInput) => Promise<ScanAndReadResult>;
	scanPq: (input: ScanPqInput) => Promise<PqTransaction[]>;
	signShrincs: (input: ShrincsSignInput) => Promise<string>;
};

export function createWorkerScanClient(): SyncWorkerClient {
	const worker = new Worker(new URL("./liquidScan.worker.ts", import.meta.url), {
		type: "module",
	});

	const pending = new Map<
		number,
		{ reject: (error: Error) => void; resolve: (response: SuccessResponse) => void }
	>();
	let nextId = 0;

	worker.addEventListener("message", (event: MessageEvent<SyncWorkerResponse>) => {
		const response = event.data;
		const entry = pending.get(response.id);

		if (!entry) return;

		pending.delete(response.id);

		if (response.ok) {
			entry.resolve(response);
		} else {
			entry.reject(new Error(response.error));
		}
	});

	worker.addEventListener("error", (event) => {
		logger.error("[liquid-sync] sync worker crashed", event.error, {
			at: `${event.filename}:${event.lineno}`,
			message: event.message,
		});

		const error = new Error(event.message || "Sync worker crashed.");

		for (const entry of pending.values()) entry.reject(error);

		pending.clear();
	});

	function request(input: Omit<SyncWorkerRequest, "id">): Promise<SuccessResponse> {
		nextId += 1;
		const id = nextId;

		return new Promise<SuccessResponse>((resolve, reject) => {
			pending.set(id, { reject, resolve });
			worker.postMessage({ ...input, id });
		});
	}

	return {
		async expireScans(input) {
			const response = await request({ op: "expireScans", ...input });

			if (response.op !== "expireScans") throw new Error("Unexpected sync worker response.");
		},
		async forgetScans() {
			const response = await request({ op: "forgetScans" });

			if (response.op !== "forgetScans") throw new Error("Unexpected sync worker response.");
		},
		async readActivity(input) {
			const response = await request({ op: "readActivity", ...input });

			if (response.op !== "readActivity") throw new Error("Unexpected sync worker response.");

			return { items: response.items, nextCursor: response.nextCursor };
		},
		async scan(input) {
			const response = await request({ op: "scan", ...input });

			if (response.op !== "scan") throw new Error("Unexpected sync worker response.");

			return { updates: response.updates };
		},
		async scanAndRead(input) {
			const response = await request({ op: "scanAndRead", ...input });

			if (response.op !== "scanAndRead") throw new Error("Unexpected sync worker response.");

			return { assets: response.assets, utxos: response.utxos };
		},
		async scanPq(input) {
			const response = await request({ op: "scanPq", ...input });

			if (response.op !== "scanPq") throw new Error("Unexpected sync worker response.");

			return response.transactions;
		},
		async signShrincs(input) {
			const response = await request({ op: "signShrincs", ...input });

			if (response.op !== "signShrincs") throw new Error("Unexpected sync worker response.");

			return response.signatureHex;
		},
	};
}
