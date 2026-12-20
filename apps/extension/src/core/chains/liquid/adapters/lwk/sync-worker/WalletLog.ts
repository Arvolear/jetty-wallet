import { logger } from "@/core/logger";

import type { LwkWasmModule } from "../loadLwkWasm";
import { FreshScan, type FreshScanTiming } from "./FreshScan";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;
type LwkUpdate = InstanceType<LwkWasmModule["Update"]>;
type Scan = (wollet: LwkWollet) => Promise<LwkUpdate | undefined>;

/** Where a log is kept between browser restarts. */
export type WalletLogStorage = {
	append: (update: Uint8Array, index: number) => void;
	load: () => Promise<Uint8Array[]>;
	replace: (updates: readonly Uint8Array[]) => void;
};

export type WalletLogOptions = {
	lwk: LwkWasmModule;
	/** A log this long is rebuilt from one scan of an empty wallet. */
	maxUpdates: number;
	storage?: WalletLogStorage;
	timing: FreshScanTiming;
};

/** An account's wallet together with the ordered LWK updates that built it from empty. */
export class WalletLog {
	readonly #createWollet: () => LwkWollet;
	readonly #fresh: FreshScan<void>;
	readonly #lwk: LwkWasmModule;
	readonly #maxUpdates: number;
	readonly #storage: WalletLogStorage | undefined;
	#restored = false;
	#updates: Uint8Array[] = [];
	#wollet: LwkWollet;

	constructor(
		createWollet: () => LwkWollet,
		{ lwk, maxUpdates, storage, timing }: WalletLogOptions,
	) {
		this.#createWollet = createWollet;
		this.#fresh = new FreshScan(timing);
		this.#lwk = lwk;
		this.#maxUpdates = maxUpdates;
		this.#storage = storage;
		this.#wollet = createWollet();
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

	get updates(): readonly Uint8Array[] {
		return this.#updates;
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

		// A reader may still hold the replaced wallet, so it is left to the garbage collector.
		const wollet = this.#updates.length >= this.#maxUpdates ? this.#createWollet() : this.#wollet;
		const update = await scan(wollet);
		const updates = wollet === this.#wollet ? this.#updates : [];

		if (update) {
			try {
				wollet.applyUpdate(update);
				updates.push(update.serialize());
			} finally {
				update.free();
			}
		}

		if (wollet !== this.#wollet) {
			this.#storage?.replace(updates);
		} else if (update) {
			this.#storage?.append(updates.at(-1)!, updates.length - 1);
		}

		this.#updates = updates;
		this.#wollet = wollet;
	}

	async #restore(): Promise<void> {
		if (!this.#storage) return;

		try {
			const stored = await this.#storage.load();

			WalletLog.replay(this.#lwk, stored, this.#wollet);
			this.#updates = stored;
		} catch (error) {
			logger.warn("[liquid-sync] Dropped a stored wallet log that does not replay", {
				error: String(error),
			});
			this.#wollet = this.#createWollet();
			this.#storage.replace([]);
		}
	}
}
