import { expect, test } from "../fixtures";
import { type ChainTransaction, confirmedTransaction } from "./esplora";

const NETWORK = "Local regtest";

const spentAmounts = ({ vin }: ChainTransaction) => vin.map(({ prevout }) => prevout.value);
const toSats = (amount: string) => Math.round(Number(amount) * 1e8);

test("explicit coins cover what confidential ones cannot, and sending all takes both to either address", async ({
	wallet,
}) => {
	await wallet.restore();

	const confidential = await wallet.receiveAddress(NETWORK, "Confidential");
	const explicit = await wallet.receiveAddress(NETWORK, "Explicit");

	const send = async (recipient: string, amount: string) => {
		const { shownAmount, txid } = await wallet.send(NETWORK, {
			amount,
			from: "regular",
			recipient,
		});

		return { chain: await confirmedTransaction(txid), shownAmount };
	};

	await send(explicit, "600");

	const short = await send(explicit, "500");

	expect(spentAmounts(short.chain)).toContain(600e8);

	const all = await send(confidential, "Max");

	expect(spentAmounts(all.chain)).toContain(500e8);
	expect(all.chain.vout).toHaveLength(2);

	const allToExplicit = await send(explicit, "Max");

	// Its only input is the coin that the previous send created.
	expect(toSats(allToExplicit.shownAmount) + allToExplicit.chain.fee + 1).toBe(
		toSats(all.shownAmount),
	);
	expect(allToExplicit.chain.vout).toHaveLength(3);
	expect(allToExplicit.chain.vout.map(({ value }) => value)).toContain(
		toSats(allToExplicit.shownAmount),
	);
});
