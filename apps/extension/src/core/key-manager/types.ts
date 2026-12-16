import type { AccountModelState } from "@/core/accounts/application/account-registry/model/account-model";
import type {
	AccountGroupId,
	KeySourceId,
} from "@/core/accounts/application/account-registry/model/identifiers";
import type { SecretMaterialKind } from "@/core/accounts/application/account-registry/model/key-source";
import type { TimestampMs } from "@/core/accounts/application/account-registry/model/time";

export type SecretMaterialEncoding = "utf8";

export type SecretMaterialRecord = {
	createdAt: TimestampMs;
	encoding: SecretMaterialEncoding;
	keySourceId: KeySourceId;
	kind: SecretMaterialKind;
	updatedAt: TimestampMs;
	value: string;
};

/** The explicit taproot output of `shrincs.simf` with an account's SHRINCS public key. */
export type ShrincsScript = {
	address: string;
	/** The SHRINCS public key, so a spend compiles the program without signing anything. */
	publicKey: string;
	scriptPubKey: string;
};

/** SHRINCS signing state. Only key sources listed here sign stateful, so a state without it signs stateless. */
export type ShrincsState = {
	/** The next unused leaf of each account key, by the fingerprint of the account's mnemonic. */
	nextLeaves: Record<string, number>;
	/** PQ scripts of each account whose PQ address was revealed, by chain id. Only these are tracked. */
	scripts: Record<AccountGroupId, Record<string, ShrincsScript>>;
	/** Key sources whose mnemonic this install generated. */
	statefulKeySources: KeySourceId[];
};

export type KeyManagerState = {
	accountModel: AccountModelState;
	createdAt: TimestampMs;
	secretMaterials: Record<KeySourceId, SecretMaterialRecord>;
	shrincs?: ShrincsState;
	updatedAt: TimestampMs;
	version: 2;
};

export type UpdateKeyManagerState = (
	update: (state: KeyManagerState) => KeyManagerState,
) => Promise<KeyManagerState>;

export type CreateLocalRootKeyManagerStateInput = {
	createdAt?: TimestampMs;
	keySourceId?: KeySourceId;
	name?: string;
	seedMaterial: string;
	source: "generated" | "imported";
};
