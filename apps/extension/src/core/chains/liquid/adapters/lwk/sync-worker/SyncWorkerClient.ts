import type {
	LiquidActivityEntry,
	LiquidAssetBalance,
	LiquidPqScript,
	LiquidUtxoSnapshot,
} from "../../../application/backends/LiquidWalletBackend";
import type { LiquidChainRecord } from "../../../chains/LiquidChainRecord";
import type { ShrincsSignInput } from "../../shrincs/signShrincs";
import type { PqTransaction } from "./readPqWallet";

export type ScanInput = {
	chain: LiquidChainRecord;
	descriptor: string;
	/** Scans even when the last scan is still fresh, for a refresh asked for by hand. */
	force?: boolean;
	pq?: LiquidPqScript;
};

/** The ordered LWK updates that build the account's wallet from empty. */
export type ScanResult = { updates: Uint8Array[] };

export type ScanAndReadResult = {
	assets: LiquidAssetBalance[];
	utxos: LiquidUtxoSnapshot[];
};

export type ExpireScansInput = { chain: LiquidChainRecord; descriptor: string };

export type ScanPqInput = { address: string; chain: LiquidChainRecord; force?: boolean };

export type ReadActivityInput = ScanInput & {
	cursor: string | null;
	limit: number;
	rawAssetId: string | null;
};

export type ActivityPageResult = {
	items: LiquidActivityEntry[];
	nextCursor: string | null;
};

/** Runs the Liquid scans and SHRINCS signing, in the offscreen document where there is one. */
export type SyncWorkerClient = {
	expireScans: (input: ExpireScansInput) => Promise<void>;
	forgetScans: () => Promise<void>;
	readActivity: (input: ReadActivityInput) => Promise<ActivityPageResult>;
	scan: (input: ScanInput) => Promise<ScanResult>;
	scanAndRead: (input: ScanInput) => Promise<ScanAndReadResult>;
	scanPq: (input: ScanPqInput) => Promise<PqTransaction[]>;
	signShrincs: (input: ShrincsSignInput) => Promise<string>;
};
