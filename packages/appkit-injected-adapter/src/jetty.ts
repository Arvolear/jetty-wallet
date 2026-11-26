import {
	LIQUID_NAMESPACE,
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
	type LiquidGetBalanceResult,
} from "@jetty/wallet-rpc";

import { InjectedCaipAdapter } from "./adapter";
import { liquidNetworks, liquidWalletRpcMethods } from "./liquid";
import { readMethodPolicy } from "./policy";
import type {
	InjectedCaipAdapterOptions,
	RawInjectedProvider,
	ReadBalanceContext,
	SignMessageContext,
} from "./types";

declare global {
	interface Window {
		jetty?: RawInjectedProvider;
	}
}

export const JETTY_CONNECTOR = {
	id: "jetty",
	name: "Jetty Wallet",
	rdns: "com.jettywallet",
};

async function jettySignMessage(context: SignMessageContext): Promise<{ signature: string }> {
	if (context.address === context.accountId) {
		throw new Error(
			"AppKit signs as the account id, which names a wallet account rather than a Liquid address. " +
				"Call the wallet's signMessage with an address from getAddress or getUTXOs.",
		);
	}

	const result = await context.invoke<{ signature: string } | string>(
		context.scope,
		"signMessage",
		{ address: context.address, message: context.message, protocol: "ecdsa" },
	);

	return { signature: typeof result === "string" ? result : result.signature };
}

async function jettyReadBalance({
	invoke,
	scope,
	session,
}: ReadBalanceContext): Promise<bigint | undefined> {
	if (readMethodPolicy(session, scope).getBalance !== true) return undefined;

	const { balance } = await invoke<LiquidGetBalanceResult>(scope, "getBalance");

	return BigInt(balance);
}

export type JettyAdapterOptions = Partial<InjectedCaipAdapterOptions>;

export class JettyAdapter extends InjectedCaipAdapter {
	constructor(overrides: JettyAdapterOptions = {}) {
		super({
			namespace: LIQUID_NAMESPACE,
			connector: JETTY_CONNECTOR,
			getProvider: () => window.jetty,
			methods: liquidWalletRpcMethods,
			notifications: [LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT],
			networks: liquidNetworks,
			readBalance: jettyReadBalance,
			signMessage: jettySignMessage,
			...overrides,
		});
	}
}
