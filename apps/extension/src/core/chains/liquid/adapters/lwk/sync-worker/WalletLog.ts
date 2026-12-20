import type { LwkWasmModule } from "../loadLwkWasm";
import { FreshScan, type FreshScanTiming } from "./FreshScan";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;
type LwkUpdate = InstanceType<LwkWasmModule["Update"]>;
type Scan = (wollet: LwkWollet) => Promise<LwkUpdate | undefined>;

/** An account's wallet together with the ordered LWK updates that built it from empty. */
export class WalletLog {
	readonly wollet: LwkWollet;
	readonly #fresh: FreshScan<void>;
	readonly #updates: Uint8Array[] = [];

	constructor(wollet: LwkWollet, timing: FreshScanTiming) {
		this.wollet = wollet;
		this.#fresh = new FreshScan(timing);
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

	expire(): void {
		this.#fresh.expire();
	}

	/** A scan requested while another runs shares that scan, since two updates computed on one state cannot both apply. */
	sync(scan: Scan, options?: { force?: boolean }): Promise<void> {
		return this.#fresh.run(() => this.#scanOnce(scan), options);
	}

	async #scanOnce(scan: Scan): Promise<void> {
		const update = await scan(this.wollet);

		if (!update) return;

		try {
			this.wollet.applyUpdate(update);
			this.#updates.push(update.serialize());
		} finally {
			update.free();
		}
	}
}
