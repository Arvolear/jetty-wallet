import type { Caip25Scopes } from "@jetty/appkit-injected-adapter";

import { useJettyContext } from "@/contexts/Web3Provider/JettyProvider";

export type MethodState = "silent" | "needs-approval" | "unsupported";

export function methodState(
	method: string,
	session: Caip25Scopes | null,
	chainId: string,
	isSilent: (method: string) => boolean,
): MethodState {
	const surface = session?.[chainId]?.methods ?? [];
	if (!surface.includes(method)) return "unsupported";
	return isSilent(method) ? "silent" : "needs-approval";
}

export function useMethodState(method: string): MethodState {
	const { session, chainId, isSilent } = useJettyContext();
	return methodState(method, session, chainId, isSilent);
}
