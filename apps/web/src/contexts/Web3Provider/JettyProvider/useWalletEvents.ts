import {
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
	type CaipRpcProvider,
} from "@jetty/appkit-injected-adapter";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { JETTY_BALANCE_QUERY_KEY } from "./useJettyBalance";
import { JETTY_IDENTITY_QUERY_KEY } from "./useJettyIdentity";
import { JETTY_SESSION_QUERY_KEY } from "./useJettySession";

const WALLET_EVENTS = [
	"accountsChanged",
	"chainChanged",
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
	"wallet_sessionChanged",
] as const;

export function useWalletEvents(provider: CaipRpcProvider | null): void {
	const queryClient = useQueryClient();

	useEffect(() => {
		const jetty = window.jetty;
		if (!provider || !jetty?.on) return;

		const on = jetty.on;
		const invalidate = () => {
			void queryClient.invalidateQueries({ queryKey: JETTY_SESSION_QUERY_KEY });
			void queryClient.invalidateQueries({ queryKey: JETTY_BALANCE_QUERY_KEY });
			void queryClient.invalidateQueries({ queryKey: JETTY_IDENTITY_QUERY_KEY });
		};

		const unsubscribers = WALLET_EVENTS.map((event) => on({ event, listener: invalidate }));

		return () => unsubscribers.forEach((unsubscribe) => unsubscribe?.());
	}, [provider, queryClient]);
}
