import { logger } from "@/core/logger";

import type { LwkWasmModule } from "../loadLwkWasm";
import { FreshScan, type FreshScanTiming } from "./FreshScan";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;
type LwkUpdate = InstanceType<LwkWasmModule["Update"]>;
type Scan = (wollet: LwkWollet) => Promise<LwkUpdate | undefined>;

/** The store LWK's `WolletBuilder.withExperimentalStore` writes updates to, keyed by zero-padded index. */
export type LwkUpdatesStore = {
	get: (key: string) => Uint8Array | null;
	isPersisted: () => boolean;
	put: (key: string, value: Uint8Array) => void;
	remove: (key: string) => void;
};

/** Where a log is kept between browser restarts. */
export type WalletLogStorage = {
	clear: () => void;
	load: () => Promise<Map<string, Uint8Array>>;
	put: (key: string, update: Uint8Array) => void;
	remove: (key: string) => void;
};

export type WalletLogOptions = {
	storage?: WalletLogStorage;
	timing: FreshScanTiming;
};

/**
 * An account's wallet together with the ordered LWK updates that build it from empty.
 * LWK keeps the updates: it folds a tip-only update into the one before and merges a long log into one update.
 */
export class WalletLog {
	readonly #createWollet: (store: LwkUpdatesStore) => LwkWollet;
	readonly #fresh: FreshScan<void>;
	readonly #storage: WalletLogStorage | undefined;
	readonly #updates = new Map<string, Uint8Array>();
	#restored = false;
	#wollet: LwkWollet;

	constructor(
		createWollet: (store: LwkUpdatesStore) => LwkWollet,
		{ storage, timing }: WalletLogOptions,
	) {
		this.#createWollet = createWollet;
		this.#fresh = new FreshScan(timing);
		this.#storage = storage;
		this.#wollet = this.#build();
	}

	/** Each update applies only to the state it was computed on, so an empty wallet takes the log in order. */
	static replay(lwk: LwkWasmModule, updates: readonly Uint8Array[], wollet: LwkWollet): void {
		for (const bytes of updates) {
			const update = new lwk.Update(bytes);

			try {
				wollet.applyUpdate(update);
			} finally {
				update.free();
			}
		}
	}

	get updates(): Uint8Array[] {
		return [...this.#updates]
			.toSorted(([left], [right]) => left.localeCompare(right))
			.map(([, update]) => update);
	}

	get wollet(): LwkWollet {
		return this.#wollet;
	}

	expire(): void {
		this.#fresh.expire();
	}

	/** A scan requested while another runs shares that scan, since two updates computed on one state cannot both apply. */
	sync(scan: Scan, options?: { force?: boolean }): Promise<void> {
		return this.#fresh.run(() => this.#scanOnce(scan), options);
	}

	async #scanOnce(scan: Scan): Promise<void> {
		if (!this.#restored) {
			this.#restored = true;
			await this.#restore();
		}

		const update = await scan(this.#wollet);

		if (!update) return;

		try {
			this.#wollet.applyUpdate(update);
		} finally {
			update.free();
		}
	}

	async #restore(): Promise<void> {
		if (!this.#storage) return;

		try {
			for (const [key, update] of await this.#storage.load()) this.#updates.set(key, update);

			this.#wollet = this.#build();
		} catch (error) {
			logger.warn("[liquid-sync] Dropped a stored wallet log that does not replay", {
				error: String(error),
			});
			this.#updates.clear();
			this.#storage.clear();
		}
	}

	#build(): LwkWollet {
		return this.#createWollet({
			get: (key) => this.#updates.get(key) ?? null,
			// Updates stay in clear, since readers replay them; the storage encrypts what reaches the disk.
			isPersisted: () => false,
			put: (key, value) => {
				// LWK passes a view into wasm memory, which a later call may overwrite.
				const update = value.slice();

				this.#updates.set(key, update);
				this.#storage?.put(key, update);
			},
			remove: (key) => {
				this.#updates.delete(key);
				this.#storage?.remove(key);
			},
		});
	}
}
