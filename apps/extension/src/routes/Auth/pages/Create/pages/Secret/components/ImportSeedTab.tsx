import { ClipboardPasteIcon, EraserIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";

import { logger } from "@/core/logger";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import { OnboardingFooter, OUTLINE_PILL } from "../../../../../components/Onboarding";
import { useAuthCreateContext } from "../../../index";
import { useMnemonicImport } from "../hooks/useMnemonicImport";
import { MnemonicInputGrid } from "./MnemonicGrid";

const PASTED_MS = 1500;

export function ImportSeedTab({ onComplete }: { onComplete: (mnemonic: string) => void }) {
	const {
		clear,
		getInputProps,
		isComplete,
		isEmpty,
		isValid,
		mnemonic,
		pasteFromClipboard,
		words,
	} = useMnemonicImport(useAuthCreateContext().importedSeed);
	const [pasteHint, setPasteHint] = useState<string | null>(null);
	const [pasted, setPasted] = useState(false);

	useEffect(() => {
		if (!pasted) return;

		const timeout = setTimeout(() => setPasted(false), PASTED_MS);

		return () => clearTimeout(timeout);
	}, [pasted]);

	const handlePaste = async () => {
		const result = await pasteFromClipboard();

		if (result.ok) {
			setPasteHint(null);
			setPasted(true);
			return;
		}

		if (result.error) logger.warn("Clipboard read failed", { error: result.error });
		setPasteHint(
			"Couldn't read the clipboard. Paste into the first box instead, or type the words.",
		);
	};

	const handleClear = () => {
		clear();
		setPasteHint(null);
	};

	return (
		<div className="flex flex-1 flex-col gap-4">
			<MnemonicInputGrid words={words} getInputProps={getInputProps} />

			{pasteHint && <p className="text-center text-sm opacity-50">{pasteHint}</p>}

			{isComplete && !isValid && (
				<p className="text-jetty-red text-center text-sm">This recovery phrase is invalid.</p>
			)}

			<OnboardingFooter>
				<div className="flex gap-1">
					<UiButton
						type="button"
						variant="outline"
						className={cn(OUTLINE_PILL, "flex-1 justify-start gap-2.5 px-6")}
						onClick={() => void handlePaste()}
					>
						<HugeiconsIcon icon={pasted ? Tick02Icon : ClipboardPasteIcon} size={20} />
						{pasted ? "Phrase pasted" : "Paste phrase"}
					</UiButton>
					<UiButton
						type="button"
						variant="outline"
						aria-label="Clear"
						className={cn(OUTLINE_PILL, "w-[54px]")}
						disabled={isEmpty}
						onClick={handleClear}
					>
						<HugeiconsIcon icon={EraserIcon} size={20} />
					</UiButton>
				</div>
				<UiPrimaryButton type="button" disabled={!isValid} onClick={() => onComplete(mnemonic)}>
					Continue
				</UiPrimaryButton>
			</OnboardingFooter>
		</div>
	);
}
