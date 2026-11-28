import type { FormEvent } from "react";

import { Page } from "@/common/Page";
import { readClipboardText } from "@/helpers/clipboard";
import { formatUnits } from "@/helpers/formatters";
import { FIELD_LABEL_ROW, FIELD_PILL } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import type { SendableAsset } from "../model";
import { AssetSelector } from "./AssetSelector";

const FORM_ID = "send-form";

type SendFormProps = {
	amount: string;
	assets: SendableAsset[];
	canContinue: boolean;
	error: string | null;
	isEstimatingMax: boolean;
	isPreparing: boolean;
	maxDisabled: boolean;
	onAmountChange: (value: string) => void;
	onContinue: () => void;
	onMax: () => void;
	onRecipientChange: (value: string) => void;
	onSelectAsset: (rawAssetId: string) => void;
	recipient: string;
	selectedAsset: SendableAsset | null;
};

export function SendForm({
	amount,
	assets,
	canContinue,
	error,
	isEstimatingMax,
	isPreparing,
	maxDisabled,
	onAmountChange,
	onContinue,
	onMax,
	onRecipientChange,
	onSelectAsset,
	recipient,
	selectedAsset,
}: SendFormProps) {
	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		if (canContinue) onContinue();
	};

	const paste = async () => {
		const text = await readClipboardText().catch(() => "");

		if (text) onRecipientChange(text.replace(/\s/g, ""));
	};

	return (
		<Page
			back={{ label: "Back", to: "/app" }}
			footer={
				assets.length === 0 ? undefined : (
					<UiPrimaryButton disabled={!canContinue} form={FORM_ID} type="submit">
						{isPreparing ? "Checking…" : "Continue"}
					</UiPrimaryButton>
				)
			}
			title="Send"
		>
			{assets.length === 0 ? (
				<p className="mx-auto max-w-[279px] pt-3 text-center text-lg text-balance opacity-50">
					No tokens to send yet. If the balance is still syncing, come back once it shows on the
					home screen.
				</p>
			) : (
				<form className="flex flex-col gap-4 px-6 pt-3 pb-6" id={FORM_ID} onSubmit={handleSubmit}>
					<div className="flex flex-col gap-2">
						<span className={FIELD_LABEL_ROW}>
							<span className="uppercase opacity-50">Asset</span>
						</span>
						<AssetSelector assets={assets} onSelect={onSelectAsset} selected={selectedAsset} />
					</div>

					<div className="flex flex-col gap-2">
						<label className={FIELD_LABEL_ROW} htmlFor="send-recipient">
							<span className="uppercase opacity-50">Recipient address</span>
						</label>
						<div className={cn(FIELD_PILL, "relative")}>
							<textarea
								autoComplete="off"
								className="placeholder:text-jetty-paper/50 field-sizing-content min-h-12 w-full resize-none bg-transparent py-[13px] pr-[76px] pl-6 font-mono text-sm leading-[22px] break-all outline-none placeholder:font-sans placeholder:text-base"
								id="send-recipient"
								onChange={(event) => onRecipientChange(event.target.value.replace(/\s/g, ""))}
								onKeyDown={(event) => {
									if (event.key !== "Enter") return;

									event.preventDefault();
									event.currentTarget.form?.requestSubmit();
								}}
								placeholder="Liquid address"
								rows={1}
								spellCheck={false}
								value={recipient}
							/>
							<button
								className="bg-jetty-ink border-jetty-line hover:bg-jetty-line absolute top-3 right-3 rounded-2xl border px-3 py-1 text-xs font-bold transition-colors"
								onClick={() => void paste()}
								type="button"
							>
								Paste
							</button>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<div className={FIELD_LABEL_ROW}>
							<label className="uppercase opacity-50" htmlFor="send-amount">
								Amount
							</label>
							{selectedAsset ? (
								<span className="flex items-center gap-2">
									<span className="opacity-50">
										Balance: {formatUnits(selectedAsset.amount, selectedAsset.decimals)}
									</span>
									<button
										className="text-jetty-orange font-bold uppercase transition-[filter] hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50"
										disabled={maxDisabled}
										onClick={onMax}
										type="button"
									>
										{isEstimatingMax ? "Max…" : "Max"}
									</button>
								</span>
							) : null}
						</div>
						<div className={cn(FIELD_PILL, "gap-2.5 px-6")}>
							<input
								autoComplete="off"
								className="placeholder:text-jetty-paper/50 h-12 min-w-0 flex-1 bg-transparent outline-none"
								id="send-amount"
								inputMode="decimal"
								onChange={(event) => onAmountChange(event.target.value)}
								placeholder="0.0"
								value={amount}
							/>
							{selectedAsset ? <span className="opacity-50">{selectedAsset.symbol}</span> : null}
						</div>
					</div>

					{error ? <p className="text-jetty-red px-4 text-sm break-words">{error}</p> : null}
				</form>
			)}
		</Page>
	);
}
