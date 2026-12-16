/** Stateful signatures per key: the leaves of a balanced tree of depth 10. */
export const STATEFUL_LEAVES = 1_024;

const SEED_BYTES = 48;
const MESSAGE_BYTES = 32;
const OPT_RAND_BYTES = 16;
const PUBLIC_KEY_BYTES = 48;
const MAX_SIGNATURE_BYTES = 5_777;

const MESSAGE_OFFSET = SEED_BYTES;
const OPT_RAND_OFFSET = MESSAGE_OFFSET + MESSAGE_BYTES;
const OUT_OFFSET = OPT_RAND_OFFSET + OPT_RAND_BYTES;
const BUFFER_BYTES = OUT_OFFSET + MAX_SIGNATURE_BYTES;

const WASI_ERRNO_NOSYS = 52;

type SignerExports = {
	memory: WebAssembly.Memory;
	_initialize: () => void;
	shrincs_alloc: (size: number) => number;
	shrincs_free: (pointer: number) => void;
	shrincs_key_gen: (seed: number, out: number) => number;
	shrincs_sign_stateful: (seed: number, leaf: number, message: number, out: number) => number;
	shrincs_sign_stateless: (seed: number, message: number, optRand: number, out: number) => number;
};

/**
 * SHRINCS key generation and signing with Jetty's parameters, run by shrincs-cpp compiled to WebAssembly. The seed is
 * 48 bytes, messages are 32-byte sighashes, and nothing is kept between calls.
 */
export class ShrincsSigner {
	/** Instantiates `@jetty/shrincs/shrincs.wasm`, given as bytes or a compiled module. */
	static async load(wasm: BufferSource | WebAssembly.Module): Promise<ShrincsSigner> {
		const module = wasm instanceof WebAssembly.Module ? wasm : await WebAssembly.compile(wasm);
		let memory: WebAssembly.Memory | undefined;
		const nosys = () => WASI_ERRNO_NOSYS;
		const instance = await WebAssembly.instantiate(module, {
			wasi_snapshot_preview1: {
				fd_close: nosys,
				fd_seek: nosys,
				fd_write: nosys,
				random_get: (pointer: number, length: number) => {
					crypto.getRandomValues(
						new Uint8Array(memory?.buffer ?? new ArrayBuffer(0), pointer, length),
					);

					return 0;
				},
			},
		});
		const exports = instance.exports as unknown as SignerExports;

		memory = exports.memory;
		// oxlint-disable-next-line no-underscore-dangle -- the WASI reactor's entry point
		exports._initialize();

		return new ShrincsSigner(exports);
	}

	private constructor(private readonly exports: SignerExports) {}

	/** The 48-byte public key `pk_seed ‖ sl_root ‖ sf_root`. */
	keyGen(seed: Uint8Array): Uint8Array {
		return this.call("key generation", seed, (pointer) =>
			this.exports.shrincs_key_gen(pointer, pointer + OUT_OFFSET) === 1 ? PUBLIC_KEY_BYTES : 0,
		);
	}

	/** Signs with `leaf`, which must never sign again. */
	signStateful(seed: Uint8Array, leaf: number, sighash: Uint8Array): Uint8Array {
		if (!Number.isInteger(leaf) || leaf < 0 || leaf >= STATEFUL_LEAVES) {
			throw new RangeError(`SHRINCS leaf ${leaf} is outside 0 to ${STATEFUL_LEAVES - 1}`);
		}

		return this.call("stateful signing", seed, (pointer) => {
			this.write(pointer + MESSAGE_OFFSET, sighash, MESSAGE_BYTES, "sighash");

			return this.exports.shrincs_sign_stateful(
				pointer,
				leaf,
				pointer + MESSAGE_OFFSET,
				pointer + OUT_OFFSET,
			);
		});
	}

	/** Signs stateless, hedged with `optRand` or deterministic without. */
	signStateless(seed: Uint8Array, sighash: Uint8Array, optRand?: Uint8Array): Uint8Array {
		return this.call("stateless signing", seed, (pointer) => {
			this.write(pointer + MESSAGE_OFFSET, sighash, MESSAGE_BYTES, "sighash");

			if (optRand) {
				this.write(pointer + OPT_RAND_OFFSET, optRand, OPT_RAND_BYTES, "optRand");
			}

			return this.exports.shrincs_sign_stateless(
				pointer,
				pointer + MESSAGE_OFFSET,
				optRand ? pointer + OPT_RAND_OFFSET : 0,
				pointer + OUT_OFFSET,
			);
		});
	}

	private call(action: string, seed: Uint8Array, run: (pointer: number) => number): Uint8Array {
		const pointer = this.exports.shrincs_alloc(BUFFER_BYTES);

		if (pointer === 0) {
			throw new Error(`SHRINCS ${action} is out of memory`);
		}

		try {
			this.write(pointer, seed, SEED_BYTES, "seed");

			const length = run(pointer);

			if (length === 0) {
				throw new Error(`SHRINCS ${action} failed`);
			}

			return this.memory().slice(pointer + OUT_OFFSET, pointer + OUT_OFFSET + length);
		} finally {
			this.memory().fill(0, pointer, pointer + BUFFER_BYTES);
			this.exports.shrincs_free(pointer);
		}
	}

	private write(pointer: number, bytes: Uint8Array, length: number, name: string): void {
		if (bytes.length !== length) {
			throw new RangeError(`SHRINCS ${name} must be ${length} bytes, got ${bytes.length}`);
		}

		this.memory().set(bytes, pointer);
	}

	// A fresh view each time: the memory buffer changes when the module grows its memory
	private memory(): Uint8Array {
		return new Uint8Array(this.exports.memory.buffer);
	}
}
