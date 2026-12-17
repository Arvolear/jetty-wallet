export type RejectToken =
	| "foreign-chain"
	| "foreign-format"
	| "unimplemented-construct"
	| "foreign-compiler"
	| "source-mismatch"
	| "unreadable-build-mode"
	| "unproducible-witness"
	| "foreign-asset"
	| "unbuildable-utxo-type"
	| "unbuildable-position"
	| "incomplete-request"
	| "no-such-action"
	| "no-utxo-to-spend"
	| "chain-read-failed"
	| "program-mismatch"
	| "no-fee-rate"
	| "no-funds-at-signing-address"
	| "no-wallet-key"
	| "unblindable-wallet-output"
	| "shortfall"
	| "document-fault"
	| "built-something-else";

/** The asset this wallet holds too little of, and how much more the action needs. */
/** What the wallet holds of an asset it cannot fund, and what the action needs of that asset. */
export type Shortfall = { asset: string; heldSats: bigint; neededSats: bigint };

export class Refusal extends Error {
	readonly reject: RejectToken;
	readonly shortfall?: Shortfall;

	constructor(reason: string, reject: RejectToken = "document-fault", shortfall?: Shortfall) {
		super(reason);
		this.name = "Refusal";
		this.reject = reject;

		if (shortfall) {
			this.shortfall = shortfall;
		}
	}

	get reason(): string {
		return this.message;
	}

	static attempt<T>(run: () => T): T | undefined {
		try {
			return run();
		} catch (error) {
			if (error instanceof Refusal) {
				return undefined;
			}

			throw error;
		}
	}

	static amend<T>(run: () => T, amend: (reason: string) => string, reject?: RejectToken): T {
		try {
			return run();
		} catch (error) {
			if (error instanceof Refusal) {
				throw new Refusal(amend(error.reason), reject ?? error.reject, error.shortfall);
			}

			throw error;
		}
	}
}

export function quoted(value: unknown): string {
	const text = String(value);

	return `"${text.length > 24 ? `${text.slice(0, 24)}…` : text}"`;
}
