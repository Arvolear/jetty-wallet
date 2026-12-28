import { afterEach, expect, spyOn, test } from "bun:test";

import { lwk } from "../lwkWasmForTests";
import { resolveIssuedAssetMetadata } from "./resolveAssetMetadata";

const fetched = spyOn(globalThis, "fetch");

afterEach(() => fetched.mockRestore());

test("all registry lookups of one call share one time limit", async () => {
	fetched.mockImplementation((async () => new Response(null, { status: 404 })) as never);

	const assets = Array.from({ length: 6 }, (_, index) => `${index}`.repeat(64));

	await resolveIssuedAssetMetadata(lwk, lwk.Network.testnet(), assets);

	const signals = fetched.mock.calls.map(([, init]) => init?.signal);

	expect(signals).toHaveLength(6);
	expect(new Set(signals).size).toBe(1);
	expect(signals[0]).toBeInstanceOf(AbortSignal);
});
