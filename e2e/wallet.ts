import { type BrowserContext, expect, type Locator, type Page } from "@playwright/test";

import { Dapp } from "./dapp";

// Funded by bun run regtest. The phrase is public, so it never holds real funds.
export const RECOVERY_PHRASE =
	"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

const PASSWORD = "e2e-password";

export type SentTransfer = {
	/** The review's signing line per PQ input, such as "stateful signature". */
	pqSigning: string[];
	/** The amount in the review's title, such as "0.01". */
	shownAmount: string;
	shownFeeSats: bigint;
	txid: string;
};

export class Wallet {
	readonly #context: BrowserContext;
	readonly #extensionId: string;

	constructor(context: BrowserContext, extensionId: string) {
		this.#context = context;
		this.#extensionId = extensionId;
	}

	async restore(phrase = RECOVERY_PHRASE): Promise<void> {
		const page = await this.#context.newPage();

		await page.goto(`chrome-extension://${this.#extensionId}/src/popup.html?tab#/auth/create`);
		await page.getByRole("tab", { name: "Import" }).click();
		await page.getByRole("textbox").first().fill(phrase);
		await page.getByRole("button", { name: "Continue" }).click();
		await this.#setPassword(page);
	}

	/** Creates a wallet from a new phrase, so this install signs its PQ spends stateful. */
	async create(): Promise<string> {
		const page = await this.#context.newPage();

		await page.goto(`chrome-extension://${this.#extensionId}/src/popup.html?tab#/auth/create`);
		const cells = page.locator("span.truncate").filter({ hasText: /^[a-z]+$/, visible: true });

		await expect(cells).toHaveCount(12);

		const words = await cells.allInnerTexts();

		await page.getByRole("button", { name: "Copy phrase" }).click();

		await page.getByRole("button", { name: "I saved the phrase" }).click();

		const rows = page.locator("label").filter({ hasText: /^Word \d+$/, visible: true });

		await expect(rows).toHaveCount(3);

		for (const row of await rows.all()) {
			const position = Number((await row.innerText()).replace("Word ", ""));

			await row.locator("input").fill(words[position - 1]!);
		}

		await page.getByRole("button", { name: "Continue" }).click();
		await this.#setPassword(page);

		return words.join(" ");
	}

	openDapp(): Promise<Dapp> {
		return Dapp.open(this.#context, this);
	}

	async home(network: string): Promise<Page> {
		const page = await this.#context.newPage();

		await page.goto(`chrome-extension://${this.#extensionId}/src/popup.html?tab#/app`);
		await page.getByRole("banner").getByRole("button").first().click();
		await page.getByRole("menuitemradio", { name: network }).click();
		await expect(page.getByRole("banner").getByRole("button", { name: network })).toBeVisible();

		return page;
	}

	async receiveAddress(network: string, tab: "Confidential" | "Explicit" | "PQ"): Promise<string> {
		const page = await this.home(network);

		await page.getByRole("link", { name: "Receive" }).click();
		await page.getByRole("tab", { name: tab }).click();

		const accept = page.getByRole("button", { name: "Continue, understanding the risk" });

		if (tab === "PQ" && (await accept.isVisible())) await accept.click();

		const address = page.getByText(
			{ Confidential: /^el1[0-9a-z]+$/, Explicit: /^ert1q[0-9a-z]+$/, PQ: /^ert1p[0-9a-z]+$/ }[tab],
		);

		await expect(address).toBeVisible({ timeout: 60_000 });

		const text = await address.innerText();

		await page.close();

		return text;
	}

	async waitForBalance(network: string, from: "regular" | "pq", amount: string): Promise<void> {
		const page = await this.home(network);

		await this.#openSend(page, from, amount);
		await page.close();
	}

	/** The amount "Max" sends the whole balance. */
	async send(
		network: string,
		{ amount, from, recipient }: { amount: string; from: "regular" | "pq"; recipient: string },
	): Promise<SentTransfer> {
		const page = await this.home(network);

		await this.#openSend(page, from, amount === "Max" ? "0" : amount);

		await page.getByLabel("Recipient address").fill(recipient);

		if (amount === "Max") {
			await page.getByRole("button", { name: "Max" }).click();
			await expect(page.getByLabel("Amount")).not.toHaveValue("");
		} else {
			await page.getByLabel("Amount").fill(amount);
		}

		await page.getByRole("button", { name: "Continue" }).click();

		const send = page.getByRole("button", { exact: true, name: "Send" });
		const refused = page.locator("form p.text-jetty-red");

		await expect(send.or(refused)).toBeVisible({ timeout: 120_000 });

		if (await refused.isVisible()) throw new Error(`Send refused: ${await refused.innerText()}`);

		const title = await page.getByRole("heading", { name: /^Send [\d.,]+ / }).innerText();
		const pqSigning = await page.getByText(/^(stateful|stateless) signature$/).allInnerTexts();

		await send.click();
		await expect(page.getByRole("button", { exact: true, name: "Done" })).toBeVisible({
			timeout: 120_000,
		});

		const txid = await page.getByText(/^[0-9a-f]{64}$/).innerText();
		const fee = await page
			.getByText(/^\d+ sats$/)
			.first()
			.innerText();

		await page.close();

		return {
			pqSigning,
			shownAmount: title.split(" ")[1]!.replaceAll(",", ""),
			shownFeeSats: BigInt(fee.split(" ")[0]!),
			txid,
		};
	}

	async lock(): Promise<void> {
		const page = await this.#context.newPage();

		await page.goto(`chrome-extension://${this.#extensionId}/src/popup.html?tab#/app/settings`);
		await page.getByRole("button", { name: "Lock wallet" }).click();
		await expect(page.getByRole("heading", { name: "Unlock Jetty" })).toBeVisible();
		await page.close();
	}

	async disconnectDapp(host: string): Promise<void> {
		const page = await this.#context.newPage();

		await page.goto(`chrome-extension://${this.#extensionId}/src/popup.html?tab#/app`);
		await page.getByRole("button", { name: "Connected dapps" }).click();
		await page.getByRole("button", { name: `Disconnect ${host}` }).click();
		await expect(page.getByRole("button", { name: `Disconnect ${host}` })).toBeHidden();
		await page.close();
	}

	async #openSend(page: Page, from: "regular" | "pq", amount: string): Promise<void> {
		const home = page.url();
		const pqEntry = page.getByText("PQ", { exact: true });
		const refresh = page.getByRole("button", { name: "Refresh balances" });

		await expect(async () => {
			// Screens change without changing the URL, so only a reload goes back to the home screen.
			await page.goto(home);
			await page.reload();
			await expect(refresh).toBeEnabled({ timeout: 120_000 });
			await refresh.click();
			await expect(refresh).toBeEnabled({ timeout: 120_000 });
			await page.getByRole("link", { name: "Send" }).click();
			await expect(page.getByLabel("Amount")).toBeVisible();

			if (from === "pq" && !(await pqEntry.first().isVisible())) {
				await page.getByRole("button", { name: /L-BTC/ }).first().click();
				await page.getByRole("menuitemradio", { name: /PQ/ }).click({ timeout: 2_000 });
			}

			await expect(pqEntry).toHaveCount(from === "pq" ? 1 : 0, { timeout: 1_000 });

			const balance = await page.getByText(/^Balance: /).innerText();

			expect(Number(balance.replace("Balance: ", "").replaceAll(",", ""))).toBeGreaterThan(
				Number(amount),
			);
		}).toPass({ intervals: [15_000], timeout: 360_000 });
	}

	async #setPassword(page: Page): Promise<void> {
		await page.getByPlaceholder("Enter password").fill(PASSWORD);
		await page.getByPlaceholder("Confirm password").fill(PASSWORD);
		await page.getByRole("button", { name: "Continue" }).click();
		await expect(page).toHaveURL(/#\/app/);
		await page.close();
	}

	async nextConfirmation(): Promise<Confirmation> {
		for (;;) {
			const page = await this.#context.waitForEvent("page", { timeout: 60_000 });

			await page.waitForLoadState("domcontentloaded");

			if (page.url().includes("/notification.html")) return new Confirmation(page);
		}
	}
}

export class Confirmation {
	readonly #page: Page;

	constructor(page: Page) {
		this.#page = page;
	}

	async approve(label: string): Promise<void> {
		await this.#page.getByRole("button", { exact: true, name: label }).click();
	}

	permission(name: RegExp): Locator {
		return this.#page.getByRole("checkbox", { name });
	}

	async reject(): Promise<void> {
		await this.#page.getByRole("button", { exact: true, name: "Reject" }).click();
	}

	async shownFeeSats(): Promise<bigint> {
		const fee = await this.#page
			.locator("section")
			.filter({ has: this.#page.getByRole("heading", { name: "Network fee" }) })
			.getByText(/^\d+ sats$/)
			.first()
			.textContent();

		return BigInt(fee!.split(" ")[0]!);
	}

	/** Which sides build the action: both show the Regular | PQ switch, PQ alone shows its note. */
	async sides(): Promise<"both" | "pq" | "regular"> {
		await expect(this.#page.getByRole("button", { name: /^Sign/ })).toBeVisible();

		if (await this.#page.getByRole("radiogroup", { name: "Pay from" }).isVisible()) return "both";

		return (await this.#page.getByText(/paid from the PQ address/).isVisible()) ? "pq" : "regular";
	}

	async payFrom(side: "PQ" | "Regular"): Promise<void> {
		await this.#page.getByRole("radio", { name: new RegExp(`^${side}`) }).click();
	}

	async done(): Promise<void> {
		const done = this.#page.getByRole("button", { exact: true, name: "Done" });
		const failure = this.#page.getByRole("heading", { name: "The request failed" });

		await expect(done.or(failure)).toBeVisible({ timeout: 120_000 });

		if (await failure.isVisible()) {
			throw new Error(await failure.locator("..").innerText());
		}

		await done.click();
	}
}
