import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

import { shrincsArguments, ShrincsSigner } from "@jetty/shrincs";
import { parseTransaction } from "@jetty/tx-manifest";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

import { deriveShrincsKey } from "@/core/key-manager/shrincs/shrincsKey";

import type { LiquidUtxoSnapshot } from "../../application/backends/LiquidWalletBackend";
import { smplx } from "../smplx/smplxWasmForTests";
import {
	buildPqDraft,
	createPqPlanner,
	planPqTransfer,
	type PqTools,
	type PqTransferRequest,
	signPqPlan,
} from "./pqTransaction";

const require = createRequire(import.meta.url);
const MNEMONIC =
	"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const POLICY = "5ac9f65c0efcc4775e0baec4ec03abdde22473cd3cf33c0419ca290e0751b225";
const TOKEN = "aa".repeat(32);
const RECIPIENT = `0014${"22".repeat(20)}`;
const BLINDING_KEY = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
const PQ = { address: "ert1p", publicKey: "00".repeat(48), scriptPubKey: `5120${"33".repeat(32)}` };

// 10 sats per input and output
function estimate({ inputs, outputs }: { inputs: unknown[]; outputs: unknown[] }): bigint {
	return BigInt(10 * (inputs.length + outputs.length));
}

function request(overrides: Partial<PqTransferRequest>): PqTransferRequest {
	return {
		amountSats: 0n,
		coins: [],
		pq: PQ,
		rawAssetId: POLICY,
		rawPolicyAssetId: POLICY,
		recipient: { scriptPubKey: RECIPIENT },
		sendAll: false,
		statefulLeaves: 1_024,
		...overrides,
	};
}

function coin(index: number, amountSats: bigint, rawAssetId = POLICY): LiquidUtxoSnapshot {
	return {
		address: PQ.address,
		amountSats: amountSats.toString(),
		confidential: false,
		lock: "pq",
		rawAssetId,
		scriptPubKey: PQ.scriptPubKey,
		height: 1,
		txid: txid(index),
		txOut: txOut(PQ.scriptPubKey, amountSats, rawAssetId),
		vout: 0,
	};
}

function txid(index: number): string {
	return index.toString(16).padStart(2, "0").repeat(32);
}

function txOut(scriptPubKey: string, amountSats: bigint, rawAssetId = POLICY): string {
	const asset = rawAssetId.match(/../gu)?.toReversed().join("");
	const length = (scriptPubKey.length / 2).toString(16).padStart(2, "0");

	return `01${asset}01${amountSats.toString(16).padStart(16, "0")}00${length}${scriptPubKey}`;
}

describe("planPqTransfer", () => {
	test("a send takes the largest coins and returns change to the PQ address", () => {
		const plan = planPqTransfer(
			request({ amountSats: 600n, coins: [coin(1, 300n), coin(2, 1_000n), coin(3, 500n)] }),
			estimate,
		);

		expect(plan.inputs.map((input) => input.coin.txid)).toEqual([txid(2)]);
		expect(plan.feeSats).toBe(30n);
		expect(plan.outputs).toEqual([
			{ amountSats: 600n, asset: POLICY, scriptPubKey: RECIPIENT },
			{ amountSats: 370n, asset: POLICY, scriptPubKey: PQ.scriptPubKey },
		]);
	});

	test("an asset send pays the fee from policy-asset coins", () => {
		const plan = planPqTransfer(
			request({
				amountSats: 5n,
				coins: [coin(1, 5n, TOKEN), coin(2, 1_000n)],
				rawAssetId: TOKEN,
			}),
			estimate,
		);

		expect(plan.inputs.map((input) => input.coin.txid)).toEqual([txid(1), txid(2)]);
		expect(plan.outputs.map(({ amountSats, asset }) => [asset, amountSats])).toEqual([
			[TOKEN, 5n],
			[POLICY, 1_000n - plan.feeSats],
		]);
	});

	test("inputs past the unused leaves sign stateless", () => {
		const plan = planPqTransfer(
			request({ amountSats: 900n, coins: [coin(1, 500n), coin(2, 500n)], statefulLeaves: 1 }),
			estimate,
		);

		expect(plan.inputs.map(({ signing }) => signing)).toEqual(["stateful", "stateless"]);
	});

	test("a confidential recipient gets two blinded outputs split as requested", () => {
		const plan = planPqTransfer(
			request({
				amountSats: 600n,
				coins: [coin(1, 1_000n)],
				recipient: { blinding: { key: BLINDING_KEY, split: 0.25 }, scriptPubKey: RECIPIENT },
			}),
			estimate,
		);

		expect(plan.outputs.map(({ amountSats, blindingKey }) => [amountSats, blindingKey])).toEqual([
			[150n, BLINDING_KEY],
			[450n, BLINDING_KEY],
			[1_000n - 600n - plan.feeSats, undefined],
		]);
	});
});

describe("signPqPlan", async () => {
	const signer = await ShrincsSigner.load(
		await readFile(require.resolve("@jetty/shrincs/shrincs.wasm")),
	);
	const source = await readFile(require.resolve("@jetty/shrincs/shrincs.simf"), "utf8");
	const { seed } = deriveShrincsKey(MNEMONIC);
	const publicKey = signer.keyGen(seed);
	const program = new smplx.Program(source, shrincsArguments(publicKey));
	const pq = {
		address: program.trAddress("elements-regtest"),
		publicKey: bytesToHex(publicKey),
		scriptPubKey: program.scriptPubkey("elements-regtest"),
	};
	const tools: PqTools = { network: "elements-regtest", smplx, source };

	program.free();

	const spend = async (
		statefulLeaves: number,
		recipient: PqTransferRequest["recipient"] = { scriptPubKey: RECIPIENT },
	) => {
		const plan = createPqPlanner(
			tools,
			request({
				amountSats: 50_000n,
				coins: [
					{
						...coin(1, 100_000n),
						scriptPubKey: pq.scriptPubKey,
						txOut: txOut(pq.scriptPubKey, 100_000n),
					},
				],
				pq,
				recipient,
				statefulLeaves,
			}),
		)(100);
		const hex = await signPqPlan(tools, pq, plan, MNEMONIC, 100, async (stateful, sighashHex) =>
			stateful
				? signer.signStateful(seed, 0, hexToBytes(sighashHex))
				: signer.signStateless(seed, hexToBytes(sighashHex)),
		);
		const parsed = parseTransaction(hex);

		if (!parsed.ok) throw new Error(parsed.reason);

		return { plan, txOuts: parsed.transaction.txOuts };
	};

	test("a stateful spend pays the recipient, the PQ change and the fee smplx estimates", async () => {
		const { plan, txOuts } = await spend(1);
		const dt = buildPqDraft(smplx, source, pq, plan);

		expect(smplx.Wallet.estimateStrictFee(dt, "elements-regtest", 100)).toBe(plan.feeSats);
		dt.free();

		expect(txOuts.map(({ amountSats, scriptPubKeyHex }) => [scriptPubKeyHex, amountSats])).toEqual([
			[RECIPIENT, "50000"],
			[pq.scriptPubKey, (50_000n - plan.feeSats).toString()],
			["", plan.feeSats.toString()],
		]);
	}, 60_000);

	test("a stateless spend to a confidential recipient finalizes", async () => {
		const { plan, txOuts } = await spend(0, {
			blinding: { key: BLINDING_KEY, split: 0.5 },
			scriptPubKey: RECIPIENT,
		});

		expect(plan.inputs[0]?.signing).toBe("stateless");
		expect(txOuts).toHaveLength(4);
	}, 60_000);
});
