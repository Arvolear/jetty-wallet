import { signShrincs } from "../../shrincs/signShrincs";
import type { SyncWorkerClient } from "./createWorkerScanClient";
import {
	expireScans,
	forgetScans,
	readActivity as runReadActivity,
	scanAndRead as runScanAndRead,
	scanPq,
	scanUpdates as runScanUpdates,
} from "./liquidScanCore";

export function createInlineScanClient(): SyncWorkerClient {
	let seq = 0;

	return {
		async expireScans(input) {
			expireScans(input);
		},
		forgetScans,
		async readActivity(input) {
			return runReadActivity({ ...input, id: (seq += 1) });
		},
		async scan(input) {
			return { updates: await runScanUpdates({ ...input, id: (seq += 1) }) };
		},
		async scanAndRead(input) {
			return runScanAndRead({ ...input, id: (seq += 1) });
		},
		scanPq,
		signShrincs,
	};
}
