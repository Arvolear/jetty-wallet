import { MnemonicInputGrid } from "@/common/MnemonicGrid";
import { MnemonicClearButton, MnemonicNotice } from "@/common/MnemonicImport";
import { useMnemonicImport } from "@/common/useMnemonicImport";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import { OnboardingFooter } from "../../../../../components/Onboarding";
import { useAuthCreateContext } from "../../../index";

export function ImportSeedTab({ onComplete }: { onComplete: (mnemonic: string) => void }) {
	const entry = useMnemonicImport(useAuthCreateContext().importedSeed);

	return (
		<div className="flex flex-1 flex-col gap-4">
			<MnemonicInputGrid words={entry.words} getInputProps={entry.getInputProps} />
			<MnemonicNotice entry={entry} />

			<OnboardingFooter>
				<MnemonicClearButton entry={entry} />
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
