import { Copy01Icon, LinkSquare02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { UiButton } from "@/ui/UiButton/base";
import { UiCopyButton } from "@/ui/UiCopyButton";
import { OUTLINE_PILL, UiPrimaryButton } from "@/ui/UiPrimaryButton";

import { ConfirmationLayout, hostOf } from "./ConfirmationLayout";
import { AmountRow, ConfirmationNote, ConfirmationSection } from "./ConfirmationParts";
import { ShownAsset } from "./ShownAsset";

export type TransactionReceiptData = {
	assets: Record<string, { decimals: number; ticker: string }>;
	changes: { amount: string; asset: string }[];
	explorerUrl?: string;
	fee: string;
	network: string;
	txid?: string;
};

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
	const spent = (sats: bigint) => (-sats).toString();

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
	const holder = origin === undefined ? "The dapp" : hostOf(origin);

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
			<ConfirmationSection title={sent ? "Balance changes" : "If the dapp sends the transaction"}>
				{receipt.changes.map((change) => {
					const known = receipt.assets[change.asset];

					return (
						<AmountRow
							key={change.asset}
							asset={new ShownAsset(change.asset, known?.ticker, known?.decimals)}
							units={BigInt(change.amount)}
						/>
					);
				})}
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
					<UiCopyButton
						className="glass bg-jetty-ink/60 hover:bg-jetty-paper/5 flex items-start gap-3 rounded-2xl px-4 py-3 text-left transition-colors"
						value={receipt.txid}
					>
						{(copied) => (
							<>
								<span className="min-w-0 flex-1 font-mono text-sm break-all">{receipt.txid}</span>
								<HugeiconsIcon
									icon={copied ? Tick02Icon : Copy01Icon}
									className="mt-0.5 size-4 shrink-0 opacity-50"
								/>
							</>
						)}
					</UiCopyButton>
				</ConfirmationSection>
			)}
		</ConfirmationLayout>
	);
}

export function ConfirmationFailure({
	message,
	origin,
	onClose,
}: {
	message: string;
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
		/>
	);
}
