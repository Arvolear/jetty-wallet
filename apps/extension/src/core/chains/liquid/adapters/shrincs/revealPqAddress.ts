import { setShrincsScript } from "@/core/key-manager/shrincs/shrincsState";

import type {
	LiquidPqScript,
	ResolveLiquidWalletAccountInput,
} from "../../application/backends/LiquidWalletBackend";
import { smplxNetworkOf } from "../../chains/LiquidChainRecord";
import { withAccountMnemonic } from "../lwk/wallet/withAccountMnemonic";
import { loadShrincsTools } from "./loadShrincsTools";
import { deriveShrincsScript } from "./shrincsScript";

/** The account's PQ script on the chain, once its PQ address was revealed there. */
export function readPqScript(input: ResolveLiquidWalletAccountInput): LiquidPqScript | undefined {
	return input.accountGroupId
		? input.keyManagerState.shrincs?.scripts[input.accountGroupId]?.[input.chain.id]
		: undefined;
}

export async function revealPqAddress(input: ResolveLiquidWalletAccountInput): Promise<string> {
	const known = readPqScript(input);

	if (known) return known.address;

	const { accountGroupId, chain, updateKeyManagerState } = input;
	const network = smplxNetworkOf(chain);

	if (!accountGroupId || !updateKeyManagerState || !network) {
		throw new Error(
			"Revealing a PQ address needs an account, a writable key manager and a smplx network.",
		);
	}

	const tools = await loadShrincsTools();
	const script = await withAccountMnemonic(input, (mnemonic) =>
		deriveShrincsScript(tools, mnemonic, network),
	);

	await updateKeyManagerState((state) => setShrincsScript(state, accountGroupId, chain.id, script));

	return script.address;
}
