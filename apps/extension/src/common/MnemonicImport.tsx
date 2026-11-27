import { ClipboardPasteIcon, EraserIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";

import { logger } from "@/core/logger";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

import { useMnemonicImport } from "./useMnemonicImport";

const PASTED_MS = 1500;

/** Typing or pasting a 12-word phrase, with a short "pasted" confirmation and a hint when the clipboard is out of reach. */
export function useMnemonicEntry(initial = "") {
	const importer = useMnemonicImport(initial);
	const [pasteHint, setPasteHint] = useState<string | null>(null);
	const [pasted, setPasted] = useState(false);

	useEffect(() => {
		if (!pasted) return;

		const timeout = setTimeout(() => setPasted(false), PASTED_MS);

		return () => clearTimeout(timeout);
	}, [pasted]);

	return {
		...importer,
		pasted,
		pasteHint,
		paste: async () => {
			const result = await importer.pasteFromClipboard();

			if (result.ok) {
				setPasteHint(null);
				setPasted(true);
				return;
			}

			if (result.error) logger.warn("Clipboard read failed", { error: result.error });
			setPasteHint(
				"Couldn't read the clipboard. Paste into the first box instead, or type the words.",
			);
		},
		clear: () => {
			importer.clear();
			setPasteHint(null);
		},
	};
}

export type MnemonicEntry = ReturnType<typeof useMnemonicEntry>;

/** The clipboard hint, or the warning once all 12 words are in but don't form a phrase. */
export function MnemonicNotice({ entry }: { entry: MnemonicEntry }) {
	if (entry.pasteHint) return <p className="text-center text-sm opacity-50">{entry.pasteHint}</p>;

	if (entry.isComplete && !entry.isValid) {
		return <p className="text-jetty-red text-center text-sm">This recovery phrase is invalid.</p>;
	}

	return null;
}

export function MnemonicPasteRow({ entry }: { entry: MnemonicEntry }) {
	return (
		<div className="flex gap-1">
			<UiButton
				type="button"
				variant="outline"
				className={cn(OUTLINE_PILL, "flex-1 justify-start gap-2.5 px-6")}
				onClick={() => void entry.paste()}
			>
				<HugeiconsIcon icon={entry.pasted ? Tick02Icon : ClipboardPasteIcon} size={20} />
				{entry.pasted ? "Phrase pasted" : "Paste phrase"}
			</UiButton>
			<UiButton
				type="button"
				variant="outline"
				aria-label="Clear"
				className={cn(OUTLINE_PILL, "w-[54px]")}
				disabled={entry.isEmpty}
				onClick={entry.clear}
			>
				<HugeiconsIcon icon={EraserIcon} size={20} />
			</UiButton>
		</div>
	);
}
