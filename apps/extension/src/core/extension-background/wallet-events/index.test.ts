import { expect, test } from "bun:test";

import { WalletEventBroadcaster } from ".";

const APP = "https://app.example";
const OTHER = "https://other.example";

function broadcaster(connected: () => readonly string[] | null) {
	const sent: { event: string; origins: string[]; payload: unknown }[] = [];
	const events = new WalletEventBroadcaster(
		{ emit: (event, payload, origins) => sent.push({ event, origins: [...origins], payload }) },
		connected,
	);

	return { events, sent };
}

test("an event reaches connected origins only, with its payload unchanged", () => {
	const { events, sent } = broadcaster(() => [APP]);

	events.emit("chainChanged", { chainId: "bip122:a771da8e52ee6ad581ed1e9a99825e5b" });

	expect(sent).toEqual([
		{
			event: "chainChanged",
			origins: [APP],
			payload: { chainId: "bip122:a771da8e52ee6ad581ed1e9a99825e5b" },
		},
	]);
});

test("an origin that lost its session gets the next event, then nothing", () => {
	let connected = [APP, OTHER];
	const { events, sent } = broadcaster(() => connected);

	events.refresh();
	connected = [APP];
	events.refresh();
	events.emit("wallet_sessionChanged");
	events.emit("accountsChanged");

	expect(sent.map(({ origins }) => origins)).toEqual([[APP, OTHER], [APP]]);
});

test("a lock is announced to the origins connected before the lock", () => {
	let connected: string[] | null = [APP];
	const { events, sent } = broadcaster(() => connected);

	events.refresh();
	connected = null;
	events.emit("accountsChanged");

	expect(sent.map(({ origins }) => origins)).toEqual([[APP]]);
});

test("after a restart while locked, no origin is known and nothing is sent", () => {
	const { events, sent } = broadcaster(() => null);

	events.emit("accountsChanged");

	expect(sent.map(({ origins }) => origins)).toEqual([[]]);
});
