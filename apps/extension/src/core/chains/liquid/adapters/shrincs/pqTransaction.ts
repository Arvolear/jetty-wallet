import {
	EXTRA_PADDING_STACK_BYTES,
	shrincsArguments,
	shrincsWitness,
	STATEFUL_STACK_BYTES,
	STATELESS_STACK_BYTES,
} from "@jetty/shrincs";
import { hexToBytes } from "@noble/hashes/utils.js";

import { WALLET_RPC_ERROR_REASONS, WalletRpcInvalidParamsError } from "@/core/wallet-rpc/errors";

import type {
	LiquidPqScript,
	LiquidUtxoSnapshot,
} from "../../application/backends/LiquidWalletBackend";
import type { LiquidPqSign } from "../../application/methods/processConfidentialTransaction";
import type { LiquidPqSigning } from "../../domain/LiquidRpc";
import type { SmplxElements } from "../smplx/loadSmplxWasm";

/** The bound covers the extra padding, so a retry with the extra padding pays no more. */
const STACK_BOUNDS: Record<LiquidPqSigning, number> = {
	stateful: STATEFUL_STACK_BYTES + EXTRA_PADDING_STACK_BYTES,
	stateless: STATELESS_STACK_BYTES,
};

export function pqStackBound(signing: LiquidPqSigning): number {
	return STACK_BOUNDS[signing];
}

// Each round adds coins only when the fee grew, so few rounds settle the fee
const MAX_FEE_ROUNDS = 8;

const BUDGET_SHORTFALL = "exceeds the witness budget";

const VSIZE_RATE = 1_000;

const SPLIT_SCALE = 2 ** 32;

export type PqTools = {
	network: string;
	smplx: Pick<SmplxElements, "DraftTransaction" | "Wallet">;
	source: string;
};

export type PqTransferRequest = {
	/** Ignored when `sendAll`. */
	amountSats: bigint;
	/** Confirmed coins of the PQ script. */
	coins: LiquidUtxoSnapshot[];
	pq: LiquidPqScript;
	rawAssetId: string;
	rawPolicyAssetId: string;
	/**
	 * PQ inputs and change are explicit, and smplx refuses a lone blinded output, so a confidential
	 * recipient is paid in two blinded outputs, the first taking `split` (0 to 1) of the amount.
	 */
	recipient: { blinding?: { key: string; split: number }; scriptPubKey: string };
	/** Sends every policy-asset coin, less the fee. */
	sendAll: boolean;
	/** Unused leaves this install may sign with. */
	statefulLeaves: number;
};

export type PqOutput = {
	amountSats: bigint;
	asset: string;
	blindingKey?: string;
	scriptPubKey: string;
};

export type PqLayout = {
	inputs: { coin: LiquidUtxoSnapshot; signing: LiquidPqSigning }[];
	outputs: PqOutput[];
	recipientSats: bigint;
};

export type PqPlan = PqLayout & { feeSats: bigint };

/** Spends only PQ coins, returns change to the PQ address and pays the surplus as the fee. */
export function planPqTransfer(
	request: PqTransferRequest,
	estimateFee: (layout: PqLayout) => bigint,
): PqPlan {
	let feeSats = 0n;

	for (let round = 0; round < MAX_FEE_ROUNDS; round += 1) {
		const layout = layOut(request, feeSats);
		const estimated = estimateFee(layout);

		if (estimated <= feeSats) return { ...layout, feeSats };

		feeSats = estimated;
	}

	throw new Error("The fee of the PQ transfer did not settle.");
}

/** Plans at any fee rate in sats/kvb, sizing each layout once. */
export function createPqPlanner(
	tools: PqTools,
	request: PqTransferRequest,
): (feeRate: number) => PqPlan {
	const feeOf = createFeeSizer();
	const estimateAt = (layout: PqLayout) => (feeRate: number) => {
		const dt = buildPqDraft(tools.smplx, tools.source, request.pq, layout);

		try {
			return tools.smplx.Wallet.estimateStrictFee(dt, tools.network, feeRate);
		} finally {
			dt.free();
		}
	};

	return (feeRate) =>
		planPqTransfer(request, (layout) => feeOf(layoutKey(layout), estimateAt(layout), feeRate));
}

/**
 * Fees at any rate from one smplx estimate per layout key. A SHRINCS input compiles the verifier,
 * so each layout is sized once: at 1,000 sats/kvb the fee is the vsize, and other rates round
 * that vsize as smplx does.
 */
export function createFeeSizer(): (
	key: string,
	estimateAt: (feeRate: number) => bigint,
	feeRate: number,
) => bigint {
	const vsizes = new Map<string, number>();

	return (key, estimateAt, feeRate) => {
		let vsize = vsizes.get(key);

		if (vsize === undefined) {
			vsize = Number(estimateAt(VSIZE_RATE));
			vsizes.set(key, vsize);
		}

		return feeAt(vsize, feeRate);
	};
}

/** Signs each input's `sighashAll` with `sign` and returns the signed transaction hex. */
export async function signPqPlan(
	tools: PqTools,
	pq: LiquidPqScript,
	plan: PqPlan,
	mnemonic: string,
	feeRate: number,
	sign: LiquidPqSign,
): Promise<string> {
	const wallet = new tools.smplx.Wallet(mnemonic, tools.network);
	const dt = buildPqDraft(tools.smplx, tools.source, pq, plan);

	try {
		const signing = new Map(plan.inputs.map((input, index) => [index, input.signing]));

		return (await signPqDraft(wallet, dt, feeRate, signing, sign)).hex;
	} finally {
		dt.free();
		wallet.free();
	}
}

/**
 * Pays the draft's policy-asset surplus as the fee, signs each external input's `sighashAll`
 * with `sign` as `signing` says, and finalizes. The caller frees the wallet and the draft.
 */
export async function signPqDraft(
	wallet: InstanceType<SmplxElements["Wallet"]>,
	dt: InstanceType<SmplxElements["DraftTransaction"]>,
	feeRate: number,
	signing: ReadonlyMap<number, LiquidPqSigning>,
	sign: LiquidPqSign,
): Promise<{ feeSats: bigint; hex: string; txid: string }> {
	const prepared = wallet.prepareStrictFee(dt, feeRate);
	const stateful: { index: number; signature: Uint8Array }[] = [];

	try {
		for (const external of prepared.externalInputs()) {
			const { index, sighashAll } = external;
			const leafNeeded = signing.get(index) === "stateful";

			external.free();

			// oxlint-disable-next-line no-await-in-loop -- each leaf is persisted before the next one is taken
			const signature = await sign(leafNeeded, sighashAll);

			prepared.setWitness(index, shrincsWitness(signature));

			if (leafNeeded) stateful.push({ index, signature });
		}

		const signed = finalize(wallet, prepared, stateful);

		try {
			return { feeSats: signed.feeSats, hex: signed.hex, txid: signed.txid };
		} finally {
			signed.free();
		}
	} finally {
		prepared.free();
	}
}

export function buildPqDraft<DT extends InstanceType<SmplxElements["DraftTransaction"]>>(
	smplx: { DraftTransaction: new () => DT },
	source: string,
	pq: LiquidPqScript,
	layout: PqLayout,
): DT {
	const dt = new smplx.DraftTransaction();
	const argumentsJson = shrincsArguments(hexToBytes(pq.publicKey));

	try {
		for (const [index, { coin, signing }] of layout.inputs.entries()) {
			dt.addProgramInput(coin.txid, coin.vout, coin.txOut, source, argumentsJson);
			dt.setExternalWitness(index, STACK_BOUNDS[signing]);
		}

		for (const output of layout.outputs) {
			dt.addOutput(output.scriptPubKey, output.amountSats, output.asset, output.blindingKey);
		}

		return dt;
	} catch (error) {
		dt.free();

		throw error;
	}
}

function layOut(request: PqTransferRequest, feeSats: bigint): PqLayout {
	const { pq, rawAssetId, rawPolicyAssetId } = request;
	const coins: LiquidUtxoSnapshot[] = [];
	const outputs: PqOutput[] = [];
	let recipientSats = request.amountSats;

	if (request.sendAll && rawAssetId === rawPolicyAssetId) {
		const all = coinsOf(request, rawPolicyAssetId);

		recipientSats = sum(all) - feeSats;

		if (all.length === 0 || recipientSats <= 0n) throw shortfall();

		coins.push(...all);
	} else {
		if (recipientSats <= 0n) {
			throw new WalletRpcInvalidParamsError(
				"The amount must be above zero.",
				undefined,
				WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
			);
		}

		const needs = new Map([[rawAssetId, recipientSats]]);

		needs.set(rawPolicyAssetId, (needs.get(rawPolicyAssetId) ?? 0n) + feeSats);

		for (const [asset, needed] of needs) {
			const picked = pick(coinsOf(request, asset), needed);
			const changeSats = sum(picked) - needed;

			coins.push(...picked);

			if (changeSats > 0n)
				outputs.push({ amountSats: changeSats, asset, scriptPubKey: pq.scriptPubKey });
		}
	}

	outputs.unshift(...recipientOutputs(request, recipientSats));

	return {
		inputs: coins.map((coin, index) => ({
			coin,
			signing: index < request.statefulLeaves ? "stateful" : "stateless",
		})),
		outputs,
		recipientSats,
	};
}

function recipientOutputs({ rawAssetId, recipient }: PqTransferRequest, amountSats: bigint) {
	const { blinding, scriptPubKey } = recipient;

	if (blinding === undefined) return [{ amountSats, asset: rawAssetId, scriptPubKey }];

	if (amountSats < 2n) {
		throw new WalletRpcInvalidParamsError(
			"The amount is too small to pay a confidential address from PQ coins.",
			undefined,
			WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
		);
	}

	const scaled =
		(amountSats * BigInt(Math.floor(blinding.split * SPLIT_SCALE))) / BigInt(SPLIT_SCALE);
	const first = scaled < 1n ? 1n : scaled > amountSats - 1n ? amountSats - 1n : scaled;

	return [first, amountSats - first].map((part) => ({
		amountSats: part,
		asset: rawAssetId,
		blindingKey: blinding.key,
		scriptPubKey,
	}));
}

/** Largest first, so a send uses up as few leaves as it can. */
function coinsOf(request: PqTransferRequest, asset: string): LiquidUtxoSnapshot[] {
	return request.coins
		.filter((coin) => coin.rawAssetId === asset && coin.height !== null)
		.toSorted((a, b) => (BigInt(b.amountSats) > BigInt(a.amountSats) ? 1 : -1));
}

function pick(coins: LiquidUtxoSnapshot[], needed: bigint): LiquidUtxoSnapshot[] {
	const picked: LiquidUtxoSnapshot[] = [];

	for (const coin of coins) {
		if (sum(picked) >= needed) break;

		picked.push(coin);
	}

	if (sum(picked) < needed) throw shortfall();

	return picked;
}

function sum(coins: LiquidUtxoSnapshot[]): bigint {
	return coins.reduce((total, coin) => total + BigInt(coin.amountSats), 0n);
}

function shortfall(): WalletRpcInvalidParamsError {
	return new WalletRpcInvalidParamsError(
		"Not enough funds on the PQ address to cover the amount and the network fee.",
		undefined,
		WALLET_RPC_ERROR_REASONS.INVALID_TRANSFER_REQUEST,
	);
}

/** A stateful signature whose pruned program is too small for its cost needs the extra padding. */
function finalize(
	wallet: InstanceType<SmplxElements["Wallet"]>,
	prepared: Parameters<InstanceType<SmplxElements["Wallet"]>["finalizePrepared"]>[0],
	stateful: { index: number; signature: Uint8Array }[],
) {
	try {
		return wallet.finalizePrepared(prepared);
	} catch (error) {
		if (stateful.length === 0 || !String(error).includes(BUDGET_SHORTFALL)) throw error;

		for (const { index, signature } of stateful) {
			prepared.setWitness(index, shrincsWitness(signature, { extraPadding: true }));
		}

		return wallet.finalizePrepared(prepared);
	}
}

/** smplx's `ceil(vsize * rate / 1000)` in f32. */
function feeAt(vsize: number, feeRate: number): bigint {
	const product = Math.fround(Math.fround(vsize) * Math.fround(feeRate));

	return BigInt(Math.ceil(Math.fround(product / VSIZE_RATE)));
}

/** What a layout's size depends on: its inputs, their signing, and its outputs' scripts and blinding. */
function layoutKey({ inputs, outputs }: PqLayout): string {
	return JSON.stringify([
		inputs.map(({ coin, signing }) => [coin.txid, coin.vout, signing]),
		outputs.map(({ asset, blindingKey, scriptPubKey }) => [
			asset,
			Boolean(blindingKey),
			scriptPubKey,
		]),
	]);
}
