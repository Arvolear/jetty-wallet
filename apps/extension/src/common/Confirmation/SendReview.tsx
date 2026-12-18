import { useState } from "react";

import { PqBadge } from "@/common/PqBadge";
import type { TransferQuote } from "@/core/accounts/application/accounts-rpc/model/types";

import { AssetsGroup, ConfirmationDetails, DetailsGroup, DetailsRow } from "./ConfirmationDetails";
import { ConfirmationActions, ConfirmationLayout } from "./ConfirmationLayout";
import { AmountRow, ConfirmationNote, ConfirmationSection, TextBlock } from "./ConfirmationParts";
import { DEFAULT_TARGET_BLOCKS, FeeSpeedPicker } from "./FeeSpeedPicker";
import type { ShownAsset } from "./ShownAsset";

const EDGE = 8;

export type SendReviewData = {
	quotes: TransferQuote[];
	recipientAddress: string;
	recipientConfidential: boolean;
};

type SendReviewProps = {
	origin?: string;
	account?: string;
	network: string;
	signer?: string;
	rejectLabel: string;
	asset: ShownAsset;
	feeAsset: ShownAsset;
	review: SendReviewData;
	error?: string | null;
	isSending?: boolean;
	onReject: () => void;
	onConfirm: (quote: TransferQuote) => void;
};

export function SendReview({
	origin,
	account,
	network,
	signer,
	rejectLabel,
	asset,
	feeAsset,
	review,
	error = null,
	isSending = false,
	onReject,
	onConfirm,
}: SendReviewProps) {
	const [targetBlocks, setTargetBlocks] = useState(DEFAULT_TARGET_BLOCKS);
	const quote =
		review.quotes.find((candidate) => candidate.targetBlocks === targetBlocks) ??
		review.quotes.at(-1)!;
	const amount = BigInt(quote.amount);
	const fee = BigInt(quote.feeSats);
	const pqSigning = quote.pqSigning ?? [];

	return (
		<ConfirmationLayout
			origin={origin}
			account={account}
			network={network}
			title={`Send ${asset.amountWithLabel(amount)}`}
			statement={
				review.recipientConfidential ? "To a confidential address." : "To an explicit address."
			}
			footer={
				<ConfirmationActions
					signer={signer}
					rejectLabel={rejectLabel}
					confirmLabel="Send"
					busyLabel={pqSigning.length > 0 ? "Signing" : "Sending"}
					busy={isSending}
					onReject={onReject}
					onConfirm={() => onConfirm(quote)}
				/>
			}
		>
			<ConfirmationSection
				title="Balance changes"
				aside={
					pqSigning.length > 0 ? (
						<span className="-my-1 flex">
							<PqBadge />
						</span>
					) : undefined
				}
			>
				{asset.id === feeAsset.id ? (
					<AmountRow asset={asset} units={-(amount + fee)} note="Payment and fee" />
				) : (
					<>
						<AmountRow asset={asset} units={-amount} note="Payment" />
						<AmountRow asset={feeAsset} units={-fee} note="Network fee" />
					</>
				)}
			</ConfirmationSection>
			<TextBlock title="To">
				<span className="font-mono text-[13px] break-all">
					<strong className="font-bold">{review.recipientAddress.slice(0, EDGE)}</strong>
					<span className="text-foreground/70">{review.recipientAddress.slice(EDGE, -EDGE)}</span>
					<strong className="font-bold">{review.recipientAddress.slice(-EDGE)}</strong>
				</span>
			</TextBlock>
			{!review.recipientConfidential ? (
				<ConfirmationNote tone="warning">
					This address is explicit. Anyone can see the amount and asset of this transfer on the
					Liquid network.
				</ConfirmationNote>
			) : pqSigning.length > 0 ? (
				<ConfirmationNote tone="warning">
					PQ coins are explicit, so anyone can work out the amount and asset of this transfer. The
					recipient gets the amount as two confidential coins.
				</ConfirmationNote>
			) : null}
			<FeeSpeedPicker value={targetBlocks} fees={review.quotes} onChange={setTargetBlocks} />
			<ConfirmationDetails>
				{pqSigning.length > 0 && (
					<DetailsGroup title="Inputs">
						{pqSigning.map((signing, index) => (
							<DetailsRow
								badge={<PqBadge />}
								detail={`${signing} signature`}
								index={index + 1}
								// oxlint-disable-next-line react/no-array-index-key
								key={index}
								label="This account"
							/>
						))}
					</DetailsGroup>
				)}
				<AssetsGroup assets={[asset, feeAsset]} />
			</ConfirmationDetails>
			{error !== null && <p className="text-destructive px-4 text-sm break-words">{error}</p>}
		</ConfirmationLayout>
	);
}
