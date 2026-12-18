import { existsSync } from "node:fs";
import path from "node:path";

import { type BrowserContext, chromium, test as base } from "@playwright/test";

import { Dapp } from "./dapp";
import { Wallet } from "./wallet";

const EXTENSION_DIR = path.resolve(import.meta.dirname, "../apps/extension/dist");

// A new profile starts on Liquid mainnet and syncs the public backends, whose rate limits
// stall the wallet. Unresolvable hosts make those syncs fail at once instead.
const PUBLIC_LIQUID_HOSTS = [
	"blockstream.info",
	"*.blockstream.info",
	"waterfalls.liquidwebwallet.org",
];

export const test = base.extend<{
	context: BrowserContext;
	dapp: Dapp;
	/** Opens another browser profile with the extension, closed when the test ends. */
	newProfile: () => Promise<Wallet>;
	wallet: Wallet;
}>({
	// eslint-disable-next-line no-empty-pattern -- Playwright reads fixture dependencies from the pattern.
	context: async ({}, use) => {
		const context = await launchProfile();

		await use(context);
		await context.close();
	},
	wallet: async ({ context }, use) => {
		await use(await walletIn(context));
	},
	dapp: async ({ context, wallet }, use) => {
		await use(await Dapp.open(context, wallet));
	},
	// eslint-disable-next-line no-empty-pattern -- Playwright reads fixture dependencies from the pattern.
	newProfile: async ({}, use) => {
		const opened: BrowserContext[] = [];

		await use(async () => {
			const context = await launchProfile();

			opened.push(context);

			return walletIn(context);
		});
		await Promise.all(opened.map((context) => context.close()));
	},
});

async function launchProfile(): Promise<BrowserContext> {
	if (!existsSync(path.join(EXTENSION_DIR, "manifest.json"))) {
		throw new Error("The extension is not built. Run bun run build first.");
	}

	const context = await chromium.launchPersistentContext("", {
		args: [
			`--disable-extensions-except=${EXTENSION_DIR}`,
			`--load-extension=${EXTENSION_DIR}`,
			`--host-resolver-rules=${PUBLIC_LIQUID_HOSTS.map((host) => `MAP ${host} ~NOTFOUND`).join(", ")}`,
		],
		channel: "chromium",
	});

	await context.grantPermissions(["clipboard-read", "clipboard-write"]);

	return context;
}

async function walletIn(context: BrowserContext): Promise<Wallet> {
	const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));

	return new Wallet(context, new URL(worker.url()).host);
}

export { expect } from "@playwright/test";
