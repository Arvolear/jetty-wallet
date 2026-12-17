import { expect, test } from "../fixtures";
import { confirmedTransaction } from "./esplora";
import { PresetRunner } from "./presetRunner";

const NETWORK = "Local regtest";
const STEP = { timeout: 420_000 };

test("dapp actions pay from the PQ address when picked, and when only PQ coins build them", async ({
	newProfile,
	wallet: funder,
}) => {
	test.setTimeout(1_800_000);

	await test.step("restore the funder", () => funder.restore(), STEP);

	const wallet = await newProfile();

	await test.step("create a wallet", () => wallet.create(), STEP);

	await test.step(
		"fund its regular and PQ addresses",
		async () => {
			for (const tab of ["Confidential", "PQ"] as const) {
				await funder.send(NETWORK, {
					amount: "0.01",
					from: "regular",
					recipient: await wallet.receiveAddress(NETWORK, tab),
				});
			}

			await wallet.waitForBalance(NETWORK, "regular", "0.009");
			await wallet.waitForBalance(NETWORK, "pq", "0.009");
		},
		STEP,
	);

	const dapp = await wallet.openDapp();

	await dapp.connect();

	const runner = await PresetRunner.open(dapp, wallet);
	const steps = [
		// The PQ side has no key to put in the minted asset's p2pk.
		{ preset: "multiasset", action: "MintReissuable", sides: "regular" },
		{ preset: "pq", action: "CreateFactory", sides: "both" },
		// The factory asset sits on the PQ address.
		{ preset: "pq", action: "CreateOffer", sides: "pq" },
		{ preset: "pq", action: "CancelOffer", sides: "pq" },
	] as const;

	for (const { preset, action, sides } of steps) {
		await test.step(
			`${preset} ${action}`,
			async () => {
				const sent = await runner.send(preset, action, { from: "PQ" });

				expect(sent.sides).toBe(sides);
				expect(BigInt(sent.result.feeSats)).toBe(sent.shownFeeSats);
				expect(BigInt((await confirmedTransaction(sent.result.txid)).fee)).toBe(sent.shownFeeSats);
			},
			STEP,
		);
	}
});
