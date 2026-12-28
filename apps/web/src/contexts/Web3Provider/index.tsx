import { JettyAdapter, liquidNetworks, liquidTestnet } from "@jetty/appkit-injected-adapter";
import type { ChainNamespace } from "@reown/appkit-common";
import { createAppKit, useAppKit, useAppKitEvents, useDisconnect } from "@reown/appkit/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createContext,
	useContext,
	useEffect,
	useRef,
	useState,
	type PropsWithChildren,
} from "react";

import { JettyProvider } from "./JettyProvider";

createAppKit({
	adapters: [new JettyAdapter()],
	networks: liquidNetworks,
	defaultNetwork: liquidTestnet,
	projectId: "d944ffeb0e1da2b4759b3fae611522ed",
	metadata: {
		name: "Jetty Wallet Liquid Dapp",
		description: "Jetty Wallet browser extension Liquid Wallet RPC test dapp",
		url: typeof window !== "undefined" ? window.location.origin : "",
		icons: [],
	},
	enableReconnect: true,
	features: {
		analytics: false,
		email: false,
		socials: false,
	},
	themeMode: "dark",
});

function isUserRejected(error: unknown): boolean {
	return (
		typeof error === "object" &&
		error !== null &&
		"data" in error &&
		typeof (error as { data?: unknown }).data === "object" &&
		(error as { data?: { reason?: unknown } }).data?.reason === "user_rejected"
	);
}

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			retry: (failureCount, error) => !isUserRejected(error) && failureCount < 3,
		},
	},
});

type Web3ContextValue = {
	isInitialized: boolean;
	connectAsync: (namespace: string) => Promise<void>;
};

const web3Context = createContext<Web3ContextValue>({
	isInitialized: false,
	connectAsync: async () => {
		throw new TypeError("Not implemented");
	},
});

export const useWeb3Context = () => useContext(web3Context);

const useConnectAsync = () => {
	const { open, close } = useAppKit();
	const { disconnect } = useDisconnect();
	const appKitEvent = useAppKitEvents();

	const [isConnecting, setIsConnecting] = useState(false);

	const resolveRef = useRef<() => void>(() => {});
	const rejectRef = useRef<(error?: Error) => void>(() => {});

	useEffect(() => {
		if (!isConnecting) return;

		if (appKitEvent?.data.event === "CONNECT_SUCCESS") {
			resolveRef.current();
			close();
			setIsConnecting(false);
			return;
		}

		if (appKitEvent?.data.event === "CONNECT_ERROR") {
			rejectRef.current(new Error("Failed to connect to the wallet"));
			close();
			setIsConnecting(false);
			return;
		}

		if (appKitEvent?.data.event === "MODAL_CLOSE") {
			if (!appKitEvent.data.properties.connected) {
				rejectRef.current(new Error("User closed the modal"));
				setIsConnecting(false);
				return;
			}

			resolveRef.current();
			close();
			setIsConnecting(false);
		}
	}, [appKitEvent, close, isConnecting]);

	return async (namespace: string) => {
		await disconnect({ namespace: namespace as ChainNamespace });

		setIsConnecting(true);

		return new Promise<void>((resolve, reject) => {
			open({ view: "Connect", namespace: namespace as ChainNamespace });
			resolveRef.current = resolve;
			rejectRef.current = reject;
		});
	};
};

export const Web3Provider = ({ children }: PropsWithChildren) => {
	const [isInitialized, setIsInitialized] = useState(false);
	const appKitEvent = useAppKitEvents();
	const connectAsync = useConnectAsync();

	useEffect(() => {
		if (appKitEvent?.data.event === "INITIALIZE" || appKitEvent?.data.event === "CONNECT_SUCCESS") {
			setIsInitialized(true);
		}
	}, [appKitEvent]);

	if (!isInitialized) return null;

	return (
		// oxlint-disable-next-line react/jsx-no-constructed-context-values -- AppKit's functions are new on every render, so a memo never hits
		<web3Context.Provider value={{ isInitialized, connectAsync }}>
			<QueryClientProvider client={queryClient}>
				<JettyProvider>{children}</JettyProvider>
			</QueryClientProvider>
		</web3Context.Provider>
	);
};
