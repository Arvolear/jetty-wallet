import { SHA256 } from "@noble/hashes/sha2.js";
import { bytesToHex, concatBytes } from "@noble/hashes/utils.js";

const PUBLIC_KEY_BYTES = 48;
const NODE_BYTES = 16;
const PADDING_CHUNK_BYTES = 512;
const PADDING_TAIL_BYTES = 128;
const EXTRA_PADDING_CHUNKS = 2;
const STATELESS_PADDING_CHUNKS = 51;

const STATEFUL = { bytes: 693, chains: 32, indicator: 0xf5, pathNodes: 10 };
const STATELESS = {
	bytes: 5_777,
	forsTrees: 10,
	forsPathNodes: 13,
	indicator: 0xff,
	layers: 5,
	layerChains: 35,
	layerPathNodes: 9,
};

const STATEFUL_TYPE = `(u128, (u16, (u16, ([u128; ${STATEFUL.chains}], [u128; ${STATEFUL.pathNodes}]))))`;
const STATELESS_TYPE =
	`(u128, ([(u128, [u128; ${STATELESS.forsPathNodes}]); ${STATELESS.forsTrees}], ` +
	`[(([u128; 32], (u128, u128, u128)), [u128; ${STATELESS.layerPathNodes}]); ${STATELESS.layers}]))`;
const CHUNK_TYPE = `[u8; ${PADDING_CHUNK_BYTES}]`;

/** The bound `setExternalWitness` takes for a stateful spend of `shrincs.simf`. */
export const STATEFUL_STACK_BYTES = 5_900;

/** The bound `setExternalWitness` takes for a stateless spend of `shrincs.simf`. */
export const STATELESS_STACK_BYTES = 38_750;

/** What `extraPadding` adds to the witness stack of a spend. */
export const EXTRA_PADDING_STACK_BYTES = 1_050;

/** The `shrincs.simf` arguments for a 48-byte SHRINCS public key `pk_seed ‖ sl_root ‖ sf_root`. */
export function shrincsArguments(publicKey: Uint8Array): string {
	if (publicKey.length !== PUBLIC_KEY_BYTES) {
		throw new Error(`a SHRINCS public key has ${PUBLIC_KEY_BYTES} bytes, got ${publicKey.length}`);
	}

	const pkSeed = publicKey.subarray(0, 16);

	return JSON.stringify({
		PK_SEED: { type: "u128", value: hex(pkSeed) },
		SEED_MIDSTATE: { type: "u256", value: hex(SeedMidstate.of(pkSeed)) },
		SF_ROOT: { type: "u128", value: hex(publicKey.subarray(32, 48)) },
		SL_ROOT: { type: "u128", value: hex(publicKey.subarray(16, 32)) },
	});
}

/**
 * The `shrincs.simf` witness for a stateful or stateless SHRINCS signature, padding included.
 *
 * A stateful signature whose pruned program is small needs `extraPadding`: smplx reports `InsufficientBudget` for
 * the spend without the extra padding.
 */
export function shrincsWitness(
	signature: Uint8Array,
	{ extraPadding = false }: { extraPadding?: boolean } = {},
): string {
	const extra = Array.from({ length: EXTRA_PADDING_CHUNKS }, (_, chunk) => paddingChunk(3 + chunk));
	const stateless = Array.from({ length: STATELESS_PADDING_CHUNKS }, (_, chunk) => [
		`STATELESS_PADDING_${chunk}`,
		{ type: CHUNK_TYPE, value: paddingChunk(3 + EXTRA_PADDING_CHUNKS + chunk) },
	]);

	return JSON.stringify({
		SIG: {
			type: `Either<${STATEFUL_TYPE}, ${STATELESS_TYPE}>`,
			value: signatureValue(new SignatureReader(signature)),
		},
		PADDING_0: { type: CHUNK_TYPE, value: paddingChunk(0) },
		PADDING_1: { type: CHUNK_TYPE, value: paddingChunk(1) },
		PADDING_2: { type: `[u8; ${PADDING_TAIL_BYTES}]`, value: paddingChunk(2, PADDING_TAIL_BYTES) },
		EXTRA_PADDING: {
			type: `Option<[${CHUNK_TYPE}; ${EXTRA_PADDING_CHUNKS}]>`,
			value: extraPadding ? `Some([${extra.join(", ")}])` : "None",
		},
		...Object.fromEntries(stateless),
	});
}

function signatureValue(reader: SignatureReader): string {
	const { indicator } = reader;

	if (indicator === STATEFUL.indicator && reader.length === STATEFUL.bytes) {
		const r = reader.node();
		const index = reader.bytes(2);
		const counter = reader.bytes(2);

		return `Left((${r}, (${index}, (${counter}, (${reader.nodes(STATEFUL.chains)}, ${reader.nodes(STATEFUL.pathNodes)})))))`;
	}

	if (indicator === STATELESS.indicator && reader.length === STATELESS.bytes) {
		const r = reader.node();
		const fors = Array.from(
			{ length: STATELESS.forsTrees },
			() => `(${reader.node()}, ${reader.nodes(STATELESS.forsPathNodes)})`,
		);
		const layers = Array.from({ length: STATELESS.layers }, () => {
			const chains = `(${reader.nodes(32)}, (${reader.node()}, ${reader.node()}, ${reader.node()}))`;

			return `(${chains}, ${reader.nodes(STATELESS.layerPathNodes)})`;
		});
		return `Right((${r}, ([${fors.join(", ")}], [${layers.join(", ")}])))`;
	}

	throw new Error(
		"only stateful signatures of a depth 10 tree and stateless signatures are supported",
	);
}

// Identical chunks would share one witness node, so each chunk starts with its own number
function paddingChunk(chunk: number, bytes = PADDING_CHUNK_BYTES): string {
	return `[${[chunk, ...Array.from({ length: bytes - 1 }, () => 0)].join(", ")}]`;
}

function hex(bytes: Uint8Array): string {
	return `0x${bytesToHex(bytes)}`;
}

class SignatureReader {
	private offset = 1;

	constructor(private readonly signature: Uint8Array) {}

	get indicator(): number | undefined {
		return this.signature[0];
	}

	get length(): number {
		return this.signature.length;
	}

	bytes(count: number): string {
		const value = hex(this.signature.subarray(this.offset, this.offset + count));

		this.offset += count;

		return value;
	}

	node(): string {
		return this.bytes(NODE_BYTES);
	}

	nodes(count: number): string {
		return `[${Array.from({ length: count }, () => this.node()).join(", ")}]`;
	}
}

class SeedMidstate extends SHA256 {
	static of(pkSeed: Uint8Array): Uint8Array {
		const hash = new SeedMidstate();
		const midstate = new Uint8Array(32);
		const view = new DataView(midstate.buffer);

		hash.update(concatBytes(pkSeed, new Uint8Array(48)));
		hash.get().forEach((word, at) => view.setUint32(at * 4, word));

		return midstate;
	}
}
