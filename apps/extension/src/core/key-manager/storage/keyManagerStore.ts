import { createSecureJsonStore } from "@/core/secure-vault/json-store/createSecureJsonStore";
import type { SecureVaultStorage } from "@/core/secure-vault/types";

import { isKeyManagerState } from "../state/guards";
import type { KeyManagerState } from "../types";

const KEY_MANAGER_STATE_STORAGE_KEY = "key-manager:state";

const keyManagerJsonStore = createSecureJsonStore<KeyManagerState>({
	key: KEY_MANAGER_STATE_STORAGE_KEY,
	parse: parseKeyManagerState,
});

let unlockedKeyManagerState: KeyManagerState | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

const stateListeners = new Set<() => void>();

function onStateChange(listener: () => void): void {
	stateListeners.add(listener);
}

function replaceUnlockedState(state: KeyManagerState): void {
	unlockedKeyManagerState = state;

	for (const listener of stateListeners) listener();
}

async function loadUnlockedState(storage?: SecureVaultStorage): Promise<KeyManagerState> {
	// A write that began before a lock may still be running.
	await writeQueue;

	const state = await keyManagerJsonStore.require(storage);

	replaceUnlockedState(state);

	return state;
}

async function setUnlockedState(
	state: KeyManagerState,
	storage?: SecureVaultStorage,
): Promise<KeyManagerState> {
	await keyManagerJsonStore.set(state, storage);
	replaceUnlockedState(state);

	return state;
}

function getUnlockedState(): KeyManagerState {
	if (!unlockedKeyManagerState) {
		throw new Error("Wallet is locked");
	}

	return unlockedKeyManagerState;
}

function getCachedState(): KeyManagerState | null {
	return unlockedKeyManagerState;
}

async function updateUnlockedState(
	update: (state: KeyManagerState) => KeyManagerState,
): Promise<KeyManagerState> {
	const run = writeQueue.then(async () => {
		const now = Date.now();
		const currentState = getUnlockedState();
		const nextState = update(currentState);
		const updatedState: KeyManagerState = {
			...nextState,
			accountModel: {
				...nextState.accountModel,
				updatedAt: now,
			},
			updatedAt: now,
		};

		await keyManagerJsonStore.set(updatedState);

		// The wallet may have been locked during the write.
		if (unlockedKeyManagerState === currentState) replaceUnlockedState(updatedState);

		return updatedState;
	});

	writeQueue = run.catch(() => undefined);

	return run;
}

function clearUnlockedState(): void {
	unlockedKeyManagerState = null;
}

export const keyManagerStore = {
	clearUnlockedState,
	getCachedState,
	getUnlockedState,
	loadUnlockedState,
	onStateChange,
	setUnlockedState,
	updateUnlockedState,
};

function parseKeyManagerState(value: unknown): KeyManagerState {
	if (!isKeyManagerState(value)) {
		throw new Error("Wallet item does not match the Jetty Wallet key manager model.");
	}

	return value;
}
