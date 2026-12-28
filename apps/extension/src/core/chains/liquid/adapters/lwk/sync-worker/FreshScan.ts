export type FreshScanTiming = {
	/** A good result this recent is reused without scanning. */
	freshMs: number;
	/** A scan still running after this long fails with the too-slow error. */
	limitMs: number;
	/** A good result this recent stands in for a failed scan. */
	staleMs: number;
	tooSlow: () => Error;
};

/** `expiries` is the count when the scan started. */
type Result<T> = { at: number; expiries: number; value: T };

/** One scan target's latest result: reused while fresh, shared while running, and kept through a short failure. */
export class FreshScan<T> {
	readonly #timing: FreshScanTiming;
	#expiries = 0;
	#last: Result<T> | null = null;
	#running: Promise<T> | null = null;

	constructor(timing: FreshScanTiming) {
		this.#timing = timing;
	}

	/** A forced run always scans, or shares the scan already running, and reports its failure. */
	async run(start: () => Promise<T>, { force = false }: { force?: boolean } = {}): Promise<T> {
		const fresh = this.#lastWithin(this.#timing.freshMs);

		if (!force && fresh?.expiries === this.#expiries) return fresh.value;

		try {
			return await this.#withinLimit(this.#join(start));
		} catch (error) {
			const stale = this.#lastWithin(this.#timing.staleMs);

			if (force || !stale) throw error;

			return stale.value;
		}
	}

	/** The next run scans, even when a scan running now succeeds. */
	expire(): void {
		this.#expiries += 1;
	}

	#lastWithin(ms: number): Result<T> | null {
		return this.#last && Date.now() - this.#last.at < ms ? this.#last : null;
	}

	#join(start: () => Promise<T>): Promise<T> {
		this.#running ??= this.#scan(start).finally(() => {
			this.#running = null;
		});

		return this.#running;
	}

	async #scan(start: () => Promise<T>): Promise<T> {
		const expiries = this.#expiries;
		const value = await start();

		this.#last = { at: Date.now(), expiries, value };

		return value;
	}

	async #withinLimit(scan: Promise<T>): Promise<T> {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const limit = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(this.#timing.tooSlow()), this.#timing.limitMs);
		});

		try {
			return await Promise.race([scan, limit]);
		} finally {
			clearTimeout(timer);
		}
	}
}
