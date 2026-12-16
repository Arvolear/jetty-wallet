import { ShrincsSigner } from "@jetty/shrincs";
import shrincsSource from "@jetty/shrincs/shrincs.simf?raw";
import shrincsWasmUrl from "@jetty/shrincs/shrincs.wasm?url";

import { loadSmplxWasm } from "../smplx/loadSmplxWasm";
import type { ShrincsTools } from "./shrincsScript";

let tools: Promise<ShrincsTools> | null = null;

export function loadShrincsTools(): Promise<ShrincsTools> {
	tools ??= (async () => ({
		signer: await ShrincsSigner.load(await WebAssembly.compileStreaming(fetch(shrincsWasmUrl))),
		smplx: (await loadSmplxWasm()).elements,
		source: shrincsSource,
	}))();

	return tools;
}
