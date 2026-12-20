import browser from "webextension-polyfill";

import { base64ToBytes } from "@/helpers/base64";
import { sleep } from "@/helpers/promise";

import type { ShrincsSignInput } from "../../shrincs/signShrincs";
import type {
	ExpireScansInput,
	ReadActivityInput,
	ScanInput,
	ScanPqInput,
	SyncWorkerClient,
} from "./createWorkerScanClient";
import { OFFSCREEN_SCAN_TARGET, type OffscreenScanResponse } from "./offscreenProtocol";

type ChromeOffscreenApi = {
	createDocument: (parameters: {
		justification: string;
		reasons: string[];
		url: string;
	}) => Promise<void>;
	hasDocument: () => Promise<boolean>;
};

export function getChromeOffscreen(): ChromeOffscreenApi | undefined {
	return (globalThis as { chrome?: { offscreen?: ChromeOffscreenApi } }).chrome?.offscreen;
}

const OFFSCREEN_DOCUMENT_URL = "src/offscreen.html";
const NOT_LISTENING = "Receiving end does not exist";
const LISTENER_WAIT_ATTEMPTS = 40;
const LISTENER_WAIT_MS = 50;

let creatingDocument: Promise<void> | null = null;

async function ensureOffscreenDocument(offscreen: ChromeOffscreenApi): Promise<void> {
	if (await offscreen.hasDocument()) return;

	creatingDocument ??= offscreen
		.createDocument({
			justification:
				"Run the Liquid wallet blockchain scan and SHRINCS signing (WASM) off the service worker thread.",
			reasons: ["WORKERS"],
			url: OFFSCREEN_DOCUMENT_URL,
		})
		.finally(() => {
			creatingDocument = null;
		});

	await creatingDocument;
}

type OffscreenRequestPayload =
	| { input: ExpireScansInput; op: "expireScans" }
	| { op: "forgetScans" }
	| { input: ScanInput; op: "scan" | "scanAndRead" }
	| { input: ReadActivityInput; op: "readActivity" }
	| { input: ScanPqInput; op: "scanPq" }
	| { input: ShrincsSignInput; op: "signShrincs" };

async function requestScan(payload: OffscreenRequestPayload): Promise<OffscreenScanResponse> {
	const offscreen = getChromeOffscreen();

	if (!offscreen) throw new Error("chrome.offscreen is unavailable in this context.");

	await ensureOffscreenDocument(offscreen);

	for (let attempt = 1; ; attempt += 1) {
		try {
			// oxlint-disable-next-line no-await-in-loop
			return (await browser.runtime.sendMessage({
				...payload,
				target: OFFSCREEN_SCAN_TARGET,
			})) as OffscreenScanResponse;
		} catch (error) {
			// A document just created may not be listening yet.
			if (attempt >= LISTENER_WAIT_ATTEMPTS || !String(error).includes(NOT_LISTENING)) throw error;

			// oxlint-disable-next-line no-await-in-loop
			await sleep(LISTENER_WAIT_MS);
		}
	}
}

export function createOffscreenScanClient(): SyncWorkerClient {
	return {
		async expireScans(input) {
			const response = await requestScan({ input, op: "expireScans" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "expireScans") throw new Error("Unexpected offscreen scan response.");
		},
		async forgetScans() {
			const response = await requestScan({ op: "forgetScans" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "forgetScans") throw new Error("Unexpected offscreen scan response.");
		},
		async readActivity(input) {
			const response = await requestScan({ input, op: "readActivity" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "readActivity") throw new Error("Unexpected offscreen scan response.");

			return { items: response.items, nextCursor: response.nextCursor };
		},
		async scan(input) {
			const response = await requestScan({ input, op: "scan" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "scan") throw new Error("Unexpected offscreen scan response.");

			return { updates: response.updatesBase64.map(base64ToBytes) };
		},
		async scanAndRead(input) {
			const response = await requestScan({ input, op: "scanAndRead" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "scanAndRead") throw new Error("Unexpected offscreen scan response.");

			return { assets: response.assets, utxos: response.utxos };
		},
		async scanPq(input) {
			const response = await requestScan({ input, op: "scanPq" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "scanPq") throw new Error("Unexpected offscreen scan response.");

			return response.transactions;
		},
		async signShrincs(input) {
			const response = await requestScan({ input, op: "signShrincs" });

			if (!response.ok) throw new Error(response.error);
			if (response.op !== "signShrincs") throw new Error("Unexpected offscreen scan response.");

			return response.signatureHex;
		},
	};
}
