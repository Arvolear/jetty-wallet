import { type FormEvent, useState } from "react";

import { MnemonicInputGrid } from "@/common/MnemonicGrid";
import { MnemonicClearButton, MnemonicNotice } from "@/common/MnemonicImport";
import { Page, PageCrumbs } from "@/common/Page";
import { useMnemonicImport } from "@/common/useMnemonicImport";
import {
	SETTINGS_CARD,
	SETTINGS_CHIP,
	SETTINGS_ROW,
} from "@/routes/App/pages/Settings/components/SettingsRow";
import { SETTINGS_TRAIL } from "@/routes/App/pages/Settings/components/settingsTrails";
import { SECTION_LABEL, SEGMENTED_LIST, SEGMENTED_TAB } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import { UiInput } from "@/ui/UiInput/base";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";
import { UiTabs, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";

type Mode = "create" | "import";

const FORM_ID = "add-account";

type AddAccountViewProps = {
	accountTypeLabel: string;
	errors: Record<Mode, string | null>;
	isSubmitting: boolean;
	onCreate: (input: { name?: string }) => void;
	onImport: (input: { mnemonic: string; name?: string }) => void;
};

export function AddAccountView({
	accountTypeLabel,
	errors,
	isSubmitting,
	onCreate,
	onImport,
}: AddAccountViewProps) {
	const [mode, setMode] = useState<Mode>("create");
	const [name, setName] = useState("");
	const entry = useMnemonicImport();

	const trimmedName = name.trim();

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		if (isSubmitting) return;

		const namePayload = trimmedName ? trimmedName : undefined;

		if (mode === "create") {
			onCreate({ name: namePayload });
			return;
		}

		if (!entry.isValid) return;

		onImport({ mnemonic: entry.mnemonic, name: namePayload });
	};

	return (
		<Page
			title={<PageCrumbs current="Add account" trail={SETTINGS_TRAIL} />}
			footer={
				<UiPrimaryButton
					disabled={isSubmitting || (mode === "import" && !entry.isValid)}
					form={FORM_ID}
					type="submit"
				>
					{isSubmitting ? "Working…" : mode === "create" ? "Create account" : "Import account"}
				</UiPrimaryButton>
			}
		>
			<form className="flex flex-col gap-4 px-6 pt-1 pb-6" id={FORM_ID} onSubmit={handleSubmit}>
				<UiTabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
					<UiTabsList className={SEGMENTED_LIST}>
						<UiTabsTrigger className={SEGMENTED_TAB} value="create">
							Create
						</UiTabsTrigger>
						<UiTabsTrigger className={SEGMENTED_TAB} value="import">
							Import
						</UiTabsTrigger>
					</UiTabsList>
				</UiTabs>

				<p className="px-4 text-sm opacity-50">
					{mode === "create"
						? "Creates the next account from this wallet's recovery phrase."
						: "Adds an account from a different recovery phrase."}
				</p>

				<div className={cn(SETTINGS_CARD, "rounded-full")}>
					<div className={cn(SETTINGS_ROW, "h-[50px] pr-3 pl-6")}>
						<span className="flex h-[26px] flex-1 items-center text-base font-medium opacity-90">
							Account type
						</span>
						<span className={cn(SETTINGS_CHIP, "pointer-events-none")}>{accountTypeLabel}</span>
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<label className={SECTION_LABEL} htmlFor="add-account-name">
						Name (optional)
					</label>
					<UiInput
						id="add-account-name"
						maxLength={40}
						onChange={(event) => setName(event.target.value)}
						placeholder={mode === "create" ? "Account name" : "Imported account"}
						value={name}
					/>
				</div>

				{mode === "import" ? (
					<div className="flex flex-col gap-2">
						<span className={SECTION_LABEL}>Recovery phrase</span>
						<div className="flex flex-col gap-4">
							<MnemonicInputGrid words={entry.words} getInputProps={entry.getInputProps} />
							<MnemonicNotice entry={entry} />
							<MnemonicClearButton entry={entry} />
						</div>
					</div>
				) : null}

				{errors[mode] ? <p className="text-jetty-red px-4 text-sm">{errors[mode]}</p> : null}
			</form>
		</Page>
	);
}
