import { createEsploraFeeRateReader, createEsploraTxOutReader } from "@jetty/tx-manifest";

import type {
	LiquidWalletAccount,
	ResolveLiquidWalletAccountInput,
} from "../application/backends/LiquidWalletBackend";
import { resolveDappAccount } from "../application/dappAccountScope";
import type {
	LiquidProcessCtContext,
	LiquidProcessCtDependencies,
} from "../application/methods/processConfidentialTransaction";
import { createLwkNetwork } from "./lwk/createLwkNetwork";
import { loadLwkWasm } from "./lwk/loadLwkWasm";
import { addressReader } from "./lwk/wallet/readAddress";
import { sentTransactions } from "./lwk/wallet/sentTransactions";
import { walletKeyOf } from "./lwk/wallet/walletKey";
import { walletUnblinder } from "./lwk/wallet/walletUnblinder";
import { withAccountMnemonic } from "./lwk/wallet/withAccountMnemonic";
import { shrincsSource } from "./shrincs/loadShrincsTools";
import { readPqReviewWallet } from "./shrincs/pqHoldings";
import { withPqSigner } from "./shrincs/pqSigner";
import { loadSmplxWasm } from "./smplx/loadSmplxWasm";
import { smplxContractTools } from "./smplx/smplxContractTools";

export const processCtDependencies: LiquidProcessCtDependencies = {
	broadcastTransaction: (account, txHex, note, from) =>
		sentTransactions.broadcast(account, txHex, note, from),
	contractTools: smplxContractTools(loadSmplxWasm, shrincsSource),
	readAddress: async (chain) => {
		const lwk = await loadLwkWasm();

		return addressReader(lwk, createLwkNetwork(lwk, chain));
	},
	readFeeRate: (chain) => createEsploraFeeRateReader(chain.settings.backend),
	readPqWallet: (context, account) => readPqReviewWallet(pqInputOf(context, account), account),
	readTxOut: (chain) => createEsploraTxOutReader(chain.settings.backend),
	rememberTransaction: (account, txHex, signedFor, from) =>
		sentTransactions.remember(account, txHex, signedFor, from),
	resolveAccount: resolveDappAccount,
	unblinder: async (account, scriptPubKeyHex) =>
		walletUnblinder(await loadLwkWasm(), account.descriptor, scriptPubKeyHex),
	walletKeyOf,
	withPqSigner: (context, account, mnemonic, use) =>
		withPqSigner(pqInputOf(context, account), mnemonic, ({ sign }) => use(sign)),
	withMnemonic: withAccountMnemonic,
};

function pqInputOf(
	{ chain, keyManagerState, updateKeyManagerState }: LiquidProcessCtContext,
	{ accountGroupId, accountGroupIndex, keySourceId }: LiquidWalletAccount,
): ResolveLiquidWalletAccountInput {
	return {
		...(accountGroupId && { accountGroupId }),
		...(accountGroupIndex !== undefined && { accountGroupIndex }),
		chain,
		keyManagerState,
		...(keySourceId && { keySourceId }),
		...(updateKeyManagerState && { updateKeyManagerState }),
	};
}
