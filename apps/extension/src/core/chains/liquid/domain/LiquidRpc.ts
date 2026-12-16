import {
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
	type LiquidSendTransferParams,
} from "@jetty/wallet-rpc";

import type { LiquidAssetId } from "./LiquidAsset";
import type { LiquidChainId } from "./LiquidChain";

export {
	LIQUID_DESCRIPTOR_FORMATS,
	LIQUID_DESCRIPTOR_TYPES,
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
	LIQUID_WALLET_RPC_METHODS,
} from "@jetty/wallet-rpc";
export type {
	LiquidDescriptorBranch,
	LiquidDescriptorBranchDescriptor,
	LiquidDescriptorFormat,
	LiquidDescriptorType,
	LiquidGetAddressResult,
	LiquidGetBalanceResult,
	LiquidGetUTXOsResult,
	LiquidGetWalletDescriptorParams,
	LiquidGetWalletDescriptorResult,
	LiquidSendTransferParams,
	LiquidSendTransferResult,
	LiquidTxOutCommitments,
	LiquidUTXO,
	LiquidWalletDescriptorEntry,
} from "@jetty/wallet-rpc";

export const LIQUID_WALLET_EVENTS = [
	"accountsChanged",
	"chainChanged",
	LIQUID_WALLET_DESCRIPTOR_CHANGED_EVENT,
] as const;

export type ParsedLiquidGetAddressParams = {
	confidential: boolean;
	index: number;
};

export type ParsedLiquidGetBalanceParams = {
	assetId?: LiquidAssetId;
};

export type ParsedLiquidGetUTXOsParams = {
	assetId?: LiquidAssetId;
};

export type ParsedLiquidSendTransferParams = Omit<LiquidSendTransferParams, "assetId"> & {
	assetId?: LiquidAssetId;
	/** Spends only the coins of this lock. Set only by the wallet's own send screen. */
	from?: LiquidSpendFrom;
	/** Set only by the wallet's own send screen, never parsed from a dapp. */
	sendAll?: boolean;
};

export type LiquidSpendFrom = "descriptor" | "pq";

/** How a PQ input is signed: stateful while the account key has unused leaves. */
export type LiquidPqSigning = "stateful" | "stateless";

export type LiquidEstimateMaxSendParams = {
	from?: LiquidSpendFrom;
	recipientAddress: string;
};

export type LiquidEstimateMaxSendResult = {
	feeSats: string;
	maxAmount: string;
};

export type LiquidTransferReview = {
	accountIdentifier: string;
	amount: string;
	assetId: LiquidAssetId;
	chainId: LiquidChainId;
	memo?: string;
	policyAssetId: LiquidAssetId;
	recipientAddress: string;
	recipientConfidential: boolean;
};

export type LiquidTransferFee = {
	feeRateSatsPerKvb: number;
	feeSats: string;
};

export type LiquidTransferQuote = LiquidTransferFee & {
	amount: string;
	/** One entry per input of a PQ send, in input order. */
	pqSigning?: LiquidPqSigning[];
};
