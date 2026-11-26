import { LIQUID_IDENTITY_CURVE, type WalletClient } from "@jetty/appkit-injected-adapter";
import { useQuery } from "@tanstack/react-query";

import { deriveDataStatus, type DataStatus } from "./status";

export const JETTY_IDENTITY_QUERY_KEY = ["jetty", "identity"] as const;

export const DEFAULT_IDENTITY = "ssh://jetty@localhost";

export type JettyIdentity = {
	publicKey: string;
	label: string;
};

export type JettyIdentityState = {
	identity: JettyIdentity | null;
	status: DataStatus;
	refresh: () => void;
};

export function useJettyIdentity(args: {
	wallet: WalletClient;
	chainId: string;
	isConnected: boolean;
	silent: boolean;
}): JettyIdentityState {
	const { wallet, chainId, isConnected, silent } = args;

	const query = useQuery({
		queryKey: [...JETTY_IDENTITY_QUERY_KEY, chainId],
		enabled: isConnected && silent,
		queryFn: async (): Promise<JettyIdentity> => {
			const result = await wallet.getIdentityPublicKey({
				curve: LIQUID_IDENTITY_CURVE,
				identity: DEFAULT_IDENTITY,
			});

			return {
				publicKey: result.publicKey,
				label: deriveIdentityLabel(result.identity, result.publicKey),
			};
		},
		staleTime: Infinity,
	});

	return {
		identity: query.data ?? null,
		status: deriveDataStatus(query, { connected: isConnected, silent }),
		refresh: () => {
			void query.refetch();
		},
	};
}

function deriveIdentityLabel(identity: string, publicKey: string): string {
	const withoutScheme = identity.replace(/^[a-z0-9+.-]+:\/\//i, "").replace(/\/+$/, "");
	if (withoutScheme) return withoutScheme;

	return publicKey.length <= 12 ? publicKey : `${publicKey.slice(0, 6)}…${publicKey.slice(-4)}`;
}
