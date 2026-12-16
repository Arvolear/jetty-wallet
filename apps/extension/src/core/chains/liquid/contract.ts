import type { ChainGroup } from "@/core/chains/application/ChainGroup";
import type { LiquidWalletRpcContext } from "@/core/chains/liquid/application/createLiquidRpcRouter";

import type {
	LiquidActivityPage,
	LiquidAssetBalance,
	LiquidPqScript,
	LiquidUtxoSnapshot,
	ResolveLiquidWalletAccountInput,
} from "./application/backends/LiquidWalletBackend";
import type { LiquidChainRecord } from "./chains/LiquidChainRecord";
import type {
	LiquidEstimateMaxSendResult,
	LiquidSendTransferResult,
	LiquidSpendFrom,
	LiquidTransferFee,
	LiquidTransferQuote,
	LiquidTransferReview,
} from "./domain/LiquidRpc";

export type LiquidReceiveAddress = {
	address: string;
	index: number;
	explicit: string;
};

export type LiquidPortfolio = {
	assets: LiquidAssetBalance[];
	utxos: LiquidUtxoSnapshot[];
};

export type LiquidScanTarget = {
	chain: LiquidChainRecord;
	descriptor: string;
	pq?: LiquidPqScript;
};

export type LiquidPopupTransferInput = {
	amount: string;
	fee?: LiquidTransferFee;
	from?: LiquidSpendFrom;
	rawAssetId?: string;
	recipientAddress: string;
	sendAll?: boolean;
};

export type LiquidPopupTransferReview = LiquidTransferReview & {
	quotes: (LiquidTransferQuote & { targetBlocks: number })[];
};

export type LiquidPopupEstimateMaxSendInput = {
	from?: LiquidSpendFrom;
	rawAssetId?: string;
	recipientAddress: string;
};

export type LiquidAccountRuntime = {
	estimateMaxSend: (
		input: ResolveLiquidWalletAccountInput,
		estimate: LiquidPopupEstimateMaxSendInput,
	) => Promise<LiquidEstimateMaxSendResult>;
	getActivity: (
		input: ResolveLiquidWalletAccountInput,
		rawAssetId: string | null,
		cursor: string | null,
	) => Promise<LiquidActivityPage>;
	getReceiveAddress: (input: ResolveLiquidWalletAccountInput) => Promise<LiquidReceiveAddress>;
	inspectTransfer: (
		input: ResolveLiquidWalletAccountInput,
		transfer: LiquidPopupTransferInput,
	) => Promise<LiquidPopupTransferReview>;
	resolveAccountIdentifier: (input: ResolveLiquidWalletAccountInput) => Promise<string>;
	resolveScanTarget: (input: ResolveLiquidWalletAccountInput) => Promise<LiquidScanTarget>;
	/** The account's PQ address, derived and tracked from the first call on. */
	revealPqAddress: (input: ResolveLiquidWalletAccountInput) => Promise<string>;
	scanPortfolio: (target: LiquidScanTarget) => Promise<LiquidPortfolio>;
	sendTransfer: (
		input: ResolveLiquidWalletAccountInput,
		transfer: LiquidPopupTransferInput,
	) => Promise<LiquidSendTransferResult>;
};

export type LiquidChainGroup = ChainGroup<LiquidWalletRpcContext, LiquidChainRecord> & {
	accountRuntime: LiquidAccountRuntime;
};
