import {
	getSession,
	readMethodPolicy,
	type Caip25GetSessionResult,
	type Caip25Scopes,
	type CaipRpcProvider,
	type MethodPolicy,
} from "@jetty/appkit-injected-adapter";
import { useQuery } from "@tanstack/react-query";

export const JETTY_SESSION_QUERY_KEY = ["jetty", "session"] as const;

export type JettySession = {
	result: Caip25GetSessionResult | null;
	session: Caip25Scopes | null;
	policy: MethodPolicy;
	refresh: () => void;
};

export function useJettySession(provider: CaipRpcProvider | null, chainId: string): JettySession {
	const query = useQuery({
		queryKey: JETTY_SESSION_QUERY_KEY,
		enabled: Boolean(provider),
		queryFn: async () => {
			if (!provider) return null;
			return getSession(provider);
		},
		refetchInterval: 4000,
		refetchIntervalInBackground: true,
		refetchOnWindowFocus: false,
		staleTime: 2000,
		initialData: null,
	});

	const result = query.data ?? null;
	const session = result?.sessionScopes ?? null;
	const policy = result ? readMethodPolicy(result, chainId) : {};

	return {
		result,
		session,
		policy,
		refresh: () => {
			void query.refetch();
		},
	};
}
