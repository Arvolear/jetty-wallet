export type WalletVaultStatus = {
	accountCount?: number;
	hasVault: boolean;
	isUnlocked: boolean;
	keyringCount?: number;
	createdAt?: number;
	updatedAt?: number;
};

export type WalletVaultCreateInput = {
	passphrase: string;
	seedMaterial: string;
	/** Whether this install generated the mnemonic or the user imported one: only a generated one signs SHRINCS stateful. */
	source: "generated" | "imported";
};

export type WalletVaultUnlockInput = {
	passphrase: string;
};
