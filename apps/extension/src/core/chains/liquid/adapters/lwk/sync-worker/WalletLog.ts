import type { LwkWasmModule } from "../loadLwkWasm";
import { FreshScan, type FreshScanTiming } from "./FreshScan";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;
type LwkUpdate = InstanceType<LwkWasmModule["Update"]>;
type Scan = (wollet: LwkWollet) => Promise<LwkUpdate | undefined>;

export type WalletLogOptions = {
	/** A log this long is rebuilt from one scan of an empty wallet. */
	maxUpdates: number;
	timing: FreshScanTiming;
};

/** An account's wallet together with the ordered LWK updates that built it from empty. */
export class WalletLog {
	readonly #createWollet: () => LwkWollet;
	readonly #fresh: FreshScan<void>;
	readonly #maxUpdates: number;
	#updates: Uint8Array[] = [];
	#wollet: LwkWollet;

	constructor(createWollet: () => LwkWollet, { maxUpdates, timing }: WalletLogOptions) {
		this.#createWollet = createWollet;
		this.#fresh = new FreshScan(timing);
		this.#maxUpdates = maxUpdates;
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

		this.#updates = updates;
		this.#wollet = wollet;
	}
}
