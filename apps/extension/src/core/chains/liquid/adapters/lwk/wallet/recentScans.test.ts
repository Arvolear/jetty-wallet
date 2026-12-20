import { describe, expect, test } from "bun:test";

import { RecentScans } from "./recentScans";

function counted(answer: () => Promise<string>) {
	const calls = { count: 0 };

	return {
		calls,
		start: () => {
			calls.count += 1;

			return answer();
		},
	};
}

const scans = () =>
	new RecentScans<string>({ limitMs: 20, reuseMs: 1_000, tooSlow: () => new Error("too slow") });

describe("RecentScans", () => {
	test("scans requested within the reuse window share one scan and its result", async () => {
		const recent = scans();
		const { calls, start } = counted(async () => "update");

		expect(await Promise.all([recent.run("a", start), recent.run("a", start)])).toEqual([
			"update",
			"update",
		]);
		expect(await recent.run("a", start)).toBe("update");
		expect(calls.count).toBe(1);
	});

	test("a failed scan is not reused", async () => {
		const recent = scans();
		const { calls, start } = counted(async () => {
			throw new Error("rate limited");
		});

		await expect(recent.run("a", start)).rejects.toThrow("rate limited");
		await expect(recent.run("a", start)).rejects.toThrow("rate limited");

		expect(calls.count).toBe(2);
	});

	test("a scan past the limit fails with the too-slow error", async () => {
		const { start } = counted(() => new Promise(() => {}));

		await expect(scans().run("a", start)).rejects.toThrow("too slow");
	});
});
