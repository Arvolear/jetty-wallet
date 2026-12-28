import { afterEach, describe, expect, setSystemTime, test } from "bun:test";

import { FreshScan } from "./FreshScan";

function counted(answers: (() => Promise<string>)[]) {
	const calls = { count: 0 };

	return {
		calls,
		start: () => {
			calls.count += 1;

			return answers[calls.count - 1]!();
		},
	};
}

const failing = async (): Promise<string> => {
	throw new Error("rate limited");
};

const fresh = () =>
	new FreshScan<string>({
		freshMs: 50,
		limitMs: 20,
		staleMs: 150,
		tooSlow: () => new Error("too slow"),
	});

const START = 1_700_000_000_000;

afterEach(() => setSystemTime());

describe("FreshScan", () => {
	test("requests within the fresh window share one scan and its result", async () => {
		const scan = fresh();
		const { calls, start } = counted([async () => "first"]);

		expect(await Promise.all([scan.run(start), scan.run(start)])).toEqual(["first", "first"]);
		expect(await scan.run(start)).toBe("first");
		expect(calls.count).toBe(1);
	});

	test("a forced request, or one after expiring, scans again within the fresh window", async () => {
		const scan = fresh();
		const { start } = counted([async () => "first", async () => "second", async () => "third"]);

		await scan.run(start);

		expect(await scan.run(start, { force: true })).toBe("second");

		scan.expire();

		expect(await scan.run(start)).toBe("third");
		expect(await scan.run(start)).toBe("third");
	});

	test("expiring during a scan makes the next request scan again", async () => {
		const scan = fresh();
		const { start } = counted([async () => "first", async () => "second"]);
		const running = scan.run(start);

		scan.expire();

		expect(await running).toBe("first");
		expect(await scan.run(start)).toBe("second");
	});

	test("a recent result stands in for a failed scan, unless the request is forced", async () => {
		const scan = fresh();
		const { start } = counted([async () => "first", failing, failing, failing]);

		setSystemTime(new Date(START));
		await scan.run(start);
		setSystemTime(new Date(START + 60));

		expect(await scan.run(start)).toBe("first");
		await expect(scan.run(start, { force: true })).rejects.toThrow("rate limited");

		setSystemTime(new Date(START + 160));

		await expect(scan.run(start)).rejects.toThrow("rate limited");
	});

	test("a scan past the limit fails with the too-slow error", async () => {
		const { start } = counted([() => new Promise(() => {})]);

		await expect(fresh().run(start)).rejects.toThrow("too slow");
	});
});
