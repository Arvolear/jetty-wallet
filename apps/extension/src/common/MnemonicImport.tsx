import { EraserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

import type { useMnemonicImport } from "./useMnemonicImport";

export type MnemonicEntry = ReturnType<typeof useMnemonicImport>;

export function MnemonicNotice({ entry }: { entry: MnemonicEntry }) {
	if (entry.isComplete && !entry.isValid) {
		return <p className="text-jetty-red text-center text-sm">This recovery phrase is invalid.</p>;
	}

	return null;
}

export function MnemonicClearButton({ entry }: { entry: MnemonicEntry }) {
	return (
		<UiButton
			type="button"
			variant="outline"
			className={cn(OUTLINE_PILL, "gap-2.5")}
			disabled={entry.isEmpty}
			onClick={entry.clear}
		>
			<HugeiconsIcon icon={EraserIcon} size={20} />
			Clear phrase
		</UiButton>
	);
}
