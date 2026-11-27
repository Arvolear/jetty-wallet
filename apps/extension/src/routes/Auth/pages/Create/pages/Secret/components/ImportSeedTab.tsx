import { MnemonicInputGrid } from "@/common/MnemonicGrid";
import { MnemonicNotice, MnemonicPasteRow, useMnemonicEntry } from "@/common/MnemonicImport";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import { OnboardingFooter } from "../../../../../components/Onboarding";
import { useAuthCreateContext } from "../../../index";

export function ImportSeedTab({ onComplete }: { onComplete: (mnemonic: string) => void }) {
	const entry = useMnemonicEntry(useAuthCreateContext().importedSeed);

	return (
		<div className="flex flex-1 flex-col gap-4">
			<MnemonicInputGrid words={entry.words} getInputProps={entry.getInputProps} />
			<MnemonicNotice entry={entry} />

			<OnboardingFooter>
				<MnemonicPasteRow entry={entry} />
				<UiPrimaryButton
					type="button"
					disabled={!entry.isValid}
					onClick={() => onComplete(entry.mnemonic)}
				>
					Continue
				</UiPrimaryButton>
			</OnboardingFooter>
		</div>
	);
}
