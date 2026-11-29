import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

import { SMPLX_COMPILER_VERSION } from "./compilerVersion";

describe("the compiler version the wallet claims", () => {
	const repositoryRoot = new URL("../../../../../../../../", import.meta.url);
	const workspaceManifest = new URL("smplx/Cargo.toml", repositoryRoot);

	function pinnedVersion(): string {
		const manifest = readFileSync(workspaceManifest, "utf8");
		const pin = /^simplicityhl\s*=\s*\{[^}]*version\s*=\s*"([^"]+)"/m.exec(manifest);

		if (!pin) {
			throw new Error(`No simplicityhl version pin found in ${workspaceManifest}`);
		}

		return pin[1];
	}

	it("reads the submodule of this repository rather than another copy", () => {
		const workspace = readFileSync(new URL("package.json", repositoryRoot), "utf8");

		expect(JSON.parse(workspace).name).toBe("jetty-wallet");
	});

	it("matches the version the submodule's workspace pins", () => {
		expect(SMPLX_COMPILER_VERSION).toBe(pinnedVersion());
	});

	it("is read from the manifest rather than defaulted", () => {
		expect(pinnedVersion()).toMatch(/^\d+\.\d+/);
	});
});
