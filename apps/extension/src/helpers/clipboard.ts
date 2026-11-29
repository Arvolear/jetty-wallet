import { useEffect, useRef, useState } from "react";

const COPIED_MS = 1500;

/** `clearAfterMs` wipes the clipboard after that long and when the component goes away, for secrets. */
export function useCopyToClipboard(clearAfterMs?: number) {
	const [copied, setCopied] = useState(false);
	const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const holdsSecret = useRef(false);

	useEffect(
		() => () => {
			clearTimeout(copiedTimer.current);
			if (holdsSecret.current) void navigator.clipboard?.writeText("").catch(() => undefined);
		},
		[],
	);

	const copy = async (text: string): Promise<boolean> => {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			return false;
		}

		setCopied(true);
		clearTimeout(copiedTimer.current);
		copiedTimer.current = setTimeout(() => setCopied(false), COPIED_MS);

		if (clearAfterMs !== undefined) {
			holdsSecret.current = true;
			setTimeout(() => {
				if (!holdsSecret.current) return;

				holdsSecret.current = false;
				void navigator.clipboard?.writeText("").catch(() => undefined);
			}, clearAfterMs);
		}

		return true;
	};

	return { copied, copy };
}
