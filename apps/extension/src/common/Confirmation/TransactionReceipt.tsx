import { LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { PqBadge } from "@/common/PqBadge";
import { PqDappNotice } from "@/common/PqDappNotice";
import type { WalletNotice } from "@/core/wallet-rpc/errors";
import { hostOf } from "@/helpers/formatters";
import { UiButton } from "@/ui/UiButton/base";
import { UiCopyCard } from "@/ui/UiCopyButton";
import { OUTLINE_PILL, UiPrimaryButton } from "@/ui/UiPrimaryButton";

import { ConfirmationLayout } from "./ConfirmationLayout";
import { AmountRow, ConfirmationNote, ConfirmationSection } from "./ConfirmationParts";
import { type KnownAssets, ShownAsset } from "./ShownAsset";

export type TransactionReceiptData = {
	assets: KnownAssets;
	changes: { amount: string; asset: string }[];
	explorerUrl?: string;
	fee: string;
	network: string;
	pq?: boolean;
	txid?: string;
};

function spent(sats: bigint): string {
	return (-sats).toString();
}

export function transferChanges({
	amount,
	asset,
	feeAsset,
	feeSats,
}: {
	amount: string;
	asset: string;
	feeAsset: string;
	feeSats: string;
}): TransactionReceiptData["changes"] {
	return asset === feeAsset
		? [{ amount: spent(BigInt(amount) + BigInt(feeSats)), asset }]
		: [
				{ amount: spent(BigInt(amount)), asset },
				{ amount: spent(BigInt(feeSats)), asset: feeAsset },
			];
}

export function TransactionReceipt({
	receipt,
	origin,
	onDone,
}: {
	receipt: TransactionReceiptData;
	origin?: string;
	onDone: () => void;
}) {
	const sent = receipt.txid !== undefined;
	const holder = origin === undefined ? "The dapp" : (hostOf(origin) ?? origin);

	return (
		<ConfirmationLayout
			origin={origin}
			network={receipt.network}
			title={sent ? "Transaction sent" : "Signed and returned"}
			statement={
				sent
					? `Sent to ${receipt.network}. Waiting for the confirmation.`
					: `${holder} now holds the signature and decides when the transaction goes out.`
			}
			footer={
				<UiPrimaryButton type="button" onClick={onDone}>
					Done
				</UiPrimaryButton>
			}
		>
			<ConfirmationSection
				title={sent ? "Balance changes" : "If the dapp sends the transaction"}
				aside={
					receipt.pq ? (
						<span className="-my-1 flex">
							<PqBadge />
						</span>
					) : undefined
				}
			>
				{receipt.changes.map((change) => (
					<AmountRow
						key={change.asset}
						asset={ShownAsset.of(change.asset, receipt.assets)}
						units={BigInt(change.amount)}
					/>
				))}
			</ConfirmationSection>
			<ConfirmationSection
				title="Network fee"
				aside={<span className="tabular-nums">{receipt.fee}</span>}
			/>
			{receipt.txid === undefined ? (
				<ConfirmationNote>
					The transaction shows up in the account activity once the dapp sends the transaction.
				</ConfirmationNote>
			) : (
				<ConfirmationSection
					title="Transaction ID"
					aside={
						receipt.explorerUrl !== undefined && (
							<a
								className="flex items-center gap-1 opacity-50 transition-opacity hover:opacity-100"
								href={receipt.explorerUrl}
								rel="noreferrer"
								target="_blank"
							>
								View on explorer
								<HugeiconsIcon icon={LinkSquare02Icon} className="size-3.5" />
							</a>
						)
					}
					plain
				>
					<UiCopyCard value={receipt.txid} />
				</ConfirmationSection>
			)}
		</ConfirmationLayout>
	);
}

export function ConfirmationFailure({
	message,
	notice,
	origin,
	onClose,
}: {
	message: string;
	notice?: WalletNotice;
	origin?: string;
	onClose: () => void;
}) {
	return (
		<ConfirmationLayout
			origin={origin}
			title="The request failed"
			statement={message}
			footer={
				<UiButton type="button" variant="outline" className={OUTLINE_PILL} onClick={onClose}>
					Close
				</UiButton>
			}
		>
			{notice?.kind === "pq-coins" ? <PqDappNotice shortOf={shownShortfall(notice)} /> : null}
		</ConfirmationLayout>
	);
}

function shownShortfall({ asset, held, missing }: WalletNotice) {
	const shown = new ShownAsset(asset.id, asset.ticker, asset.decimals);

	return {
		held: shown.amountWithLabel(BigInt(held)),
		missing: shown.amountWithLabel(BigInt(missing)),
	};
}
