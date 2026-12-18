import { ShrincsSigner } from "@jetty/shrincs";
import shrincsSource from "@jetty/shrincs/shrincs.simf?raw";
import shrincsWasmUrl from "@jetty/shrincs/shrincs.wasm?url";

import { loadSmplxWasm } from "../smplx/loadSmplxWasm";
import type { ShrincsTools } from "./shrincsScript";

export { shrincsSource };

let signer: Promise<ShrincsSigner> | null = null;

export function loadShrincsSigner(): Promise<ShrincsSigner> {
	signer ??= (async () =>
		ShrincsSigner.load(await WebAssembly.compileStreaming(fetch(shrincsWasmUrl))))().catch(
		(error: unknown) => {
			signer = null;

			throw error;
		},
	);

	return signer;
}

export async function loadShrincsTools(): Promise<ShrincsTools> {
	return {
		signer: await loadShrincsSigner(),
		smplx: (await loadSmplxWasm()).elements,
		source: shrincsSource,
	};
}
