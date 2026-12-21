export type FreshScanTiming = {
	/** A good result this recent is reused without scanning. */
	freshMs: number;
	/** A scan still running after this long fails with the too-slow error. */
	limitMs: number;
	/** A good result this recent stands in for a failed scan. */
	staleMs: number;
	tooSlow: () => Error;
};

/** One scan target's latest result: reused while fresh, shared while running, and kept through a short failure. */
export class FreshScan<T> {
	readonly #timing: FreshScanTiming;
	#expired = false;
	#last: { at: number; value: T } | null = null;
	#running: Promise<T> | null = null;

	constructor(timing: FreshScanTiming) {
		this.#timing = timing;
	}

	/** A forced run skips the fresh result but still shares a scan already running. */
	async run(start: () => Promise<T>, { force = false }: { force?: boolean } = {}): Promise<T> {
		if (
			!force &&
			!this.#expired &&
			this.#last &&
			Date.now() - this.#last.at < this.#timing.freshMs
		) {
			return this.#last.value;
		}

		try {
			return await this.#withinLimit(this.#join(start));
		} catch (error) {
			if (this.#last && Date.now() - this.#last.at < this.#timing.staleMs) return this.#last.value;

			throw error;
		}
	}

	/** The next run scans, while the last result still stands in for a failure. */
	expire(): void {
		this.#expired = true;
	}

	#join(start: () => Promise<T>): Promise<T> {
		this.#running ??= start()
			.then((value) => {
				this.#expired = false;
				this.#last = { at: Date.now(), value };

				return value;
			})
			.finally(() => {
				this.#running = null;
			});

		return this.#running;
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
