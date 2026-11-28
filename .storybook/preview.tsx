import "@/theme/global.css";
import type { Decorator, Preview } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { type ComponentType, useState } from "react";

import { ThemeProvider } from "@/contexts/ThemeProvider";
import { AppGlow } from "@/routes/App/components/AppGlow";

import { configureVaultMock, resetVaultMock, type VaultMockConfig } from "./mocks/vault";

// Routes referenced by the pages. Registering them as stubs lets <Link> build
// hrefs and <Navigate> resolve without crashing in isolation.
const KNOWN_PATHS = [
	"/app",
	"/app/settings",
	"/app/settings/account/$accountGroupId",
	"/app/settings/account/$accountGroupId/connected-dapps",
	"/app/settings/account/$accountGroupId/connected-dapps/$dappKey",
	"/app/settings/account/$accountGroupId/recovery-phrase",
	"/app/settings/add-account",
	"/app/settings/chains",
	"/app/settings/chains/add",
	"/app/settings/chains/$chainId",
	"/app/asset/$assetId",
	"/app/receive",
	"/auth/intro",
	"/auth/create",
	"/auth/create/password",
	"/local-auth",
];

/** A story sets `parameters.path` to render at a route, as the shell does at "/app". */
function createStoryRouter(Story: ComponentType, path = "/") {
	const rootRoute = createRootRoute();
	const indexRoute = createRoute({
		getParentRoute: () => rootRoute,
		path,
		component: () => <Story />,
	});
	const stubRoutes = KNOWN_PATHS.filter((stubPath) => stubPath !== path).map((stubPath) =>
		createRoute({
			getParentRoute: () => rootRoute,
			path: stubPath,
			component: () => null,
		}),
	);

	return createRouter({
		routeTree: rootRoute.addChildren([indexRoute, ...stubRoutes]),
		history: createMemoryHistory({ initialEntries: [path] }),
	});
}

const withRouter: Decorator = (Story, { parameters }) => {
	const [router] = useState(() =>
		createStoryRouter(Story as ComponentType, parameters.path as string | undefined),
	);

	return <RouterProvider router={router} />;
};

const withQueryClient: Decorator = (Story) => {
	const [client] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: { retry: false },
					mutations: { retry: false },
				},
			}),
	);

	return (
		<QueryClientProvider client={client}>
			<Story />
		</QueryClientProvider>
	);
};

/** Wallet and settings screens sit on the app shell's glow, which the shell story draws itself. */
function hasAppGlow(title: string) {
	return /^(Wallet|Settings)\//.test(title) && title !== "Wallet/Home with bottom bar";
}

// Reproduces the real browser-extension popup viewport (375 x 600).
const withPopupFrame: Decorator = (Story, { title }) => (
	<div className="bg-background text-foreground relative isolate flex h-[600px] w-[375px] flex-col overflow-clip rounded-xl border shadow-xl">
		{hasAppGlow(title) && <AppGlow />}
		<div className="relative flex min-h-0 flex-1 flex-col">
			<Story />
		</div>
	</div>
);

const withTheme: Decorator = (Story) => (
	<ThemeProvider>
		<Story />
	</ThemeProvider>
);

const withVault: Decorator = (Story, context) => {
	resetVaultMock();

	const vaultParams = context.parameters.vault as Partial<VaultMockConfig> | undefined;

	if (vaultParams) {
		configureVaultMock(vaultParams);
	}

	return <Story />;
};

const preview: Preview = {
	parameters: {
		layout: "centered",
		options: {
			storySort: {
				order: [
					"Onboarding",
					["Welcome", "Step 1 Recovery phrase", "Step 2 Password"],
					"Unlock",
					"Wallet",
					["Home", "Home with bottom bar", "Asset", "Activity", "Receive", "Send"],
					"Settings",
					[
						"Overview",
						"Account",
						"Add account",
						"Recovery phrase",
						"Networks",
						"Connected dapps",
						"Theme",
					],
					"Dapp requests",
					[
						"Connect",
						"Switch network",
						"Add network",
						"Contract action",
						"Sign PSET",
						"Sign message",
						"Sign identity",
						"Unlock",
						"Generic request",
					],
					"Components",
					["Wallet", "Settings", "Confirmation", "Liquid", "UI"],
				],
			},
		},
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
	},
	// Outermost first. The story renders inside the router (innermost).
	decorators: [withVault, withTheme, withPopupFrame, withQueryClient, withRouter],
};

export default preview;
