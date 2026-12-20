import { expect, test } from "../fixtures";
import { confirmedTransaction } from "./esplora";

const NETWORK = "Local regtest";
const STEP = { timeout: 420_000 };

test("a created wallet spends its PQ coins stateful, and the same phrase imported elsewhere spends stateless", async ({
	newProfile,
	wallet: funder,
}) => {
	test.setTimeout(1_800_000);

	// The regtest funds this phrase with an explicit coin only.
	await test.step("restore the funder", () => funder.restore(), STEP);

	const creator = await newProfile();

	const phrase = await test.step("create a wallet", () => creator.create(), STEP);
	const pqAddress = await test.step(
		"reveal its PQ address",
		() => creator.receiveAddress(NETWORK, "PQ"),
		STEP,
	);

	await test.step(
		"fund the PQ address",
		async () => {
			const sent = await funder.send(NETWORK, {
				amount: "0.01",
				from: "regular",
				recipient: pqAddress,
			});

			expect(BigInt((await confirmedTransaction(sent.txid)).fee)).toBe(sent.shownFeeSats);
		},
		STEP,
	);

	await test.step(
		"spend stateful",
		async () => {
			const sent = await creator.send(NETWORK, {
				from: "pq",
				amount: "0.002",
				recipient: await creator.receiveAddress(NETWORK, "Confidential"),
			});

			expect(sent.pqSigning).toEqual(["stateful signature"]);
			const chain = await confirmedTransaction(sent.txid);

			expect(BigInt(chain.fee)).toBe(sent.shownFeeSats);
			expect(chain.vout.filter((output) => output.valuecommitment)).toHaveLength(2);
		},
		STEP,
	);

	const importer = await test.step(
		"import the phrase in a second profile",
		async () => {
			const wallet = await newProfile();

			await wallet.restore(phrase);
			expect(await wallet.receiveAddress(NETWORK, "PQ")).toBe(pqAddress);

			return wallet;
		},
		STEP,
	);

	await test.step(
		"spend stateless",
		async () => {
			const sent = await importer.send(NETWORK, {
				from: "pq",
				amount: "0.001",
				recipient: await importer.receiveAddress(NETWORK, "Confidential"),
			});

			expect(sent.pqSigning).toEqual(["stateless signature"]);
			const chain = await confirmedTransaction(sent.txid);

			expect(BigInt(chain.fee)).toBe(sent.shownFeeSats);
			expect(chain.vout.filter((output) => output.valuecommitment)).toHaveLength(2);
		},
		STEP,
	);
});
