import type {
	LiquidActivityEntry,
	LiquidAssetBalance,
	LiquidPqScript,
	LiquidUtxoSnapshot,
} from "../../../application/backends/LiquidWalletBackend";
import type { LiquidChainRecord } from "../../../chains/LiquidChainRecord";
import type { ShrincsSignInput } from "../../shrincs/signShrincs";
import type { PqTransaction } from "./readPqWallet";

type BaseScanRequest = {
	chain: LiquidChainRecord;
	descriptor: string;
	force?: boolean;
	id: number;
	pq?: LiquidPqScript;
};

export type ScanRequest = BaseScanRequest & { op: "scan" };

export type ScanAndReadRequest = BaseScanRequest & { op: "scanAndRead" };

export type ExpireScansRequest = {
	chain: LiquidChainRecord;
	descriptor: string;
	id: number;
	op: "expireScans";
};

export type ForgetScansRequest = { id: number; op: "forgetScans" };

export type ScanPqRequest = { address: string; chain: LiquidChainRecord; id: number; op: "scanPq" };

export type ReadActivityRequest = BaseScanRequest & {
	cursor: string | null;
	limit: number;
	op: "readActivity";
	rawAssetId: string | null;
};

export type SignShrincsRequest = ShrincsSignInput & { id: number; op: "signShrincs" };

export type SyncWorkerRequest =
	| ExpireScansRequest
	| ForgetScansRequest
	| ReadActivityRequest
	| ScanRequest
	| ScanAndReadRequest
	| ScanPqRequest
	| SignShrincsRequest;

export type SyncWorkerResponse =
	| { id: number; ok: true; op: "scan"; updates: Uint8Array[] }
	| {
			assets: LiquidAssetBalance[];
			id: number;
			ok: true;
			op: "scanAndRead";
			utxos: LiquidUtxoSnapshot[];
	  }
	| {
			id: number;
			items: LiquidActivityEntry[];
			nextCursor: string | null;
			ok: true;
			op: "readActivity";
	  }
	| { id: number; ok: true; op: "expireScans" }
	| { id: number; ok: true; op: "forgetScans" }
	| { id: number; ok: true; op: "scanPq"; transactions: PqTransaction[] }
	| { id: number; ok: true; op: "signShrincs"; signatureHex: string }
	| { id: number; ok: false; error: string };
