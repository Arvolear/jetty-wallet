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
			clear: () => this.#write((store) => store.delete(entriesOf(id))),
			load: async () => {
				const stored = (await this.#readEntries(id)).map(([key, entry]) => {
					const update = lwk.Update.deserializeDecryptedBase64(entry, walletDescriptor);

					try {
						return [key, update.serialize()] as const;
					} finally {
						update.free();
					}
				});

				return new Map(stored);
			},
			// LWK calls `put` from inside a wasm call, so the encryption, a wasm call itself, waits for the write.
			put: (key, update) => this.#write((store) => store.put(encrypt(update), [id, key])),
			remove: (key) => this.#write((store) => store.delete([id, key])),
		};
	}

	clear(): Promise<void> {
		return this.#write((store) => store.clear());
	}

	#database(): Promise<IDBDatabase> {
		if (!this.#db) {
			const request = indexedDB.open(DB_NAME, 2);

			// Version 1 keyed updates by number; those logs are dropped and fetched again.
			request.addEventListener("upgradeneeded", () => {
				if (request.result.objectStoreNames.contains(STORE))
					request.result.deleteObjectStore(STORE);
				request.result.createObjectStore(STORE);
			});
			this.#db = resultOf(request);
		}

		return this.#db;
	}

	async #readEntries(id: string): Promise<[string, string][]> {
		const store = (await this.#database()).transaction(STORE, "readonly").objectStore(STORE);
		const [keys, entries] = await Promise.all([
			resultOf(store.getAllKeys(entriesOf(id))),
			resultOf(store.getAll(entriesOf(id))),
		]);

		return keys.map((key, index) => [(key as [string, string])[1], entries[index] as string]);
	}

	/** Writes run in order, as LWK's merge removes updates and then writes the merged one. */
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
	// Arrays sort after strings, so `[id, []]` bounds every string key under the id.
	return IDBKeyRange.bound([id, ""], [id, []]);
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
