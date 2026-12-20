export class RecentScans<T> {
	readonly #scans = new Map<string, { at: number; scan: Promise<T> }>();
	readonly #reuseMs: number;
	readonly #limitMs: number;
	readonly #tooSlow: () => Error;

	constructor({
		limitMs,
		reuseMs,
		tooSlow,
	}: {
		limitMs: number;
		reuseMs: number;
		tooSlow: () => Error;
	}) {
		this.#limitMs = limitMs;
		this.#reuseMs = reuseMs;
		this.#tooSlow = tooSlow;
	}

	/** Shares the result of a scan started for the same key within the reuse window; a failed scan is not reused. */
	run(key: string, start: () => Promise<T>): Promise<T> {
		return this.#withinLimit(this.#recentOrNew(key, start));
	}

	#recentOrNew(key: string, start: () => Promise<T>): Promise<T> {
		const recent = this.#scans.get(key);

		if (recent && Date.now() - recent.at < this.#reuseMs) return recent.scan;

		const scan = start();

		this.#scans.set(key, { at: Date.now(), scan });
		scan.catch(() => this.#scans.delete(key));

		return scan;
	}

	async #withinLimit(scan: Promise<T>): Promise<T> {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const limit = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(this.#tooSlow()), this.#limitMs);
		});

		try {
			return await Promise.race([scan, limit]);
		} finally {
			clearTimeout(timer);
		}
	}
}
