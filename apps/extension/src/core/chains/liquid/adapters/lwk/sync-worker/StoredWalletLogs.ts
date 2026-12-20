import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

import { logger } from "@/core/logger";

import type { LwkWasmModule } from "../loadLwkWasm";
import type { WalletLogStorage } from "./WalletLog";

const DB_NAME = "jetty-wallet-logs";
const STORE = "updates";

/** The wallet logs kept on disk, each update encrypted to its account's descriptor, so a browser restart does not refetch the whole history. */
export class StoredWalletLogs {
	#db: Promise<IDBDatabase> | null = null;
	#writes: Promise<void> = Promise.resolve();

	/** None where the context has no IndexedDB. */
	static open(): StoredWalletLogs | undefined {
		return typeof indexedDB === "undefined" ? undefined : new StoredWalletLogs();
	}

	/** The database is named by a hash of the log key, so it names no descriptor. */
	forLog(lwk: LwkWasmModule, logKey: string, descriptor: string): WalletLogStorage {
		const id = bytesToHex(sha256(utf8ToBytes(logKey)));
		const walletDescriptor = new lwk.WolletDescriptor(descriptor);
		const encrypt = (bytes: Uint8Array) => {
			const update = new lwk.Update(bytes);

			try {
				return update.serializeEncryptedBase64(walletDescriptor);
			} finally {
				update.free();
			}
		};

		return {
			append: (update, index) => {
				const stored = encrypt(update);

				this.#write((store) => store.put(stored, [id, index]));
			},
			load: async () => {
				const stored = (await this.#read((store) => store.getAll(entriesOf(id)))) as string[];

				return stored.map((entry) => {
					const update = lwk.Update.deserializeDecryptedBase64(entry, walletDescriptor);

					try {
						return update.serialize();
					} finally {
						update.free();
					}
				});
			},
			replace: (updates) => {
				const stored = updates.map(encrypt);

				this.#write((store) => {
					store.delete(entriesOf(id));
					stored.forEach((entry, index) => store.put(entry, [id, index]));
				});
			},
		};
	}

	clear(): Promise<void> {
		return this.#write((store) => store.clear());
	}

	#database(): Promise<IDBDatabase> {
		if (!this.#db) {
			const request = indexedDB.open(DB_NAME, 1);

			request.addEventListener("upgradeneeded", () => request.result.createObjectStore(STORE));
			this.#db = resultOf(request);
		}

		return this.#db;
	}

	async #read(get: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
		const db = await this.#database();

		return resultOf(get(db.transaction(STORE, "readonly").objectStore(STORE)));
	}

	/** Writes run in order, so a rebuilt log never lands before an append made earlier. */
	#write(change: (store: IDBObjectStore) => void): Promise<void> {
		this.#writes = this.#writes
			.then(async () => {
				const transaction = (await this.#database()).transaction(STORE, "readwrite");

				change(transaction.objectStore(STORE));

				await completionOf(transaction);
			})
			.catch((error: unknown) => {
				logger.warn("[liquid-sync] Could not store the wallet log", { error: String(error) });
			});

		return this.#writes;
	}
}

function entriesOf(id: string): IDBKeyRange {
	return IDBKeyRange.bound([id, 0], [id, Number.POSITIVE_INFINITY]);
}

function resultOf<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		request.addEventListener("success", () => resolve(request.result));
		request.addEventListener("error", () => reject(request.error));
	});
}

function completionOf(transaction: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		transaction.addEventListener("complete", () => resolve());
		transaction.addEventListener("error", () => reject(transaction.error));
		transaction.addEventListener("abort", () => reject(transaction.error));
	});
}
