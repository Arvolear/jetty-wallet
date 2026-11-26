export const config = {
	apiUrl: "http://localhost:3000",
	walletConnect: {
		metadata: {
			description: "Jetty Wallet browser extension",
			icons: [],
			name: "Jetty Wallet",
			url: "https://jetty.local",
		},
		projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim() || undefined,
		relayUrl: import.meta.env.VITE_WALLETCONNECT_RELAY_URL?.trim() || undefined,
		storagePrefix: "jetty-walletconnect",
	},
} as const;
