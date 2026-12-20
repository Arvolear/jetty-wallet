import type { LwkWasmModule } from "../loadLwkWasm";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;
type LwkUpdate = InstanceType<LwkWasmModule["Update"]>;

/** An account's wallet together with the ordered LWK updates that built it from empty. */
export class WalletLog {
	readonly wollet: LwkWollet;
	readonly #lwk: LwkWasmModule;
	readonly #updates: Uint8Array[] = [];

	constructor(lwk: LwkWasmModule, wollet: LwkWollet) {
		this.#lwk = lwk;
		this.wollet = wollet;
	}

	apply(update: LwkUpdate): void {
		this.wollet.applyUpdate(update);
		this.#updates.push(update.serialize());
	}

	/** Each update applies only to the state it was computed on, so an empty wallet takes the log in order. */
	replayOnto(wollet: LwkWollet): void {
		for (const bytes of this.#updates) {
			const update = new this.#lwk.Update(bytes);

			try {
				wollet.applyUpdate(update);
			} finally {
				update.free();
			}
		}
	}
}
