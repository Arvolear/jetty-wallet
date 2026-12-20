import { afterEach, describe, expect, setSystemTime, test } from "bun:test";

import { createPortfolioSyncEngine } from "./createPortfolioSyncEngine";

const DATA = { assets: [] } as never;
const START = 1_700_000_000_000;

function engineScanning(outcomes: ("fail" | "ok")[]) {
	let scans = 0;
	const engine = createPortfolioSyncEngine(async () => ({
		key: "account",
		scan: async () => {
			const outcome = outcomes[scans] ?? "ok";

			scans += 1;

			if (outcome === "fail") throw new Error("not listening yet");

			return DATA;
		},
	}));

	return { engine, scans: () => scans };
}

afterEach(() => setSystemTime());

describe("a portfolio sync", () => {
	test("that keeps failing is tried again after 5, 15, 30 and then 60 seconds", async () => {
		const { engine, scans } = engineScanning(Array.from({ length: 6 }, () => "fail" as const));
		const at = async (seconds: number) => {
			setSystemTime(new Date(START + seconds * 1_000));
			await engine.getSnapshot();
			await Bun.sleep(0);

			return scans();
		};

		setSystemTime(new Date(START));
		await engine.refresh();

		expect(await at(4)).toBe(1);
		expect(await at(5)).toBe(2);
		expect(await at(19)).toBe(2);
		expect(await at(20)).toBe(3);
		expect(await at(49)).toBe(3);
		expect(await at(50)).toBe(4);
		expect(await at(109)).toBe(4);
		expect(await at(110)).toBe(5);
		expect(await at(169)).toBe(5);
		expect(await at(170)).toBe(6);
	});

	test("that succeeded waits a minute before the next", async () => {
		const { engine, scans } = engineScanning(["ok"]);

		setSystemTime(new Date(START));
		await engine.refresh();
		setSystemTime(new Date(START + 30_000));
		await engine.getSnapshot();

		expect(scans()).toBe(1);
	});
});
