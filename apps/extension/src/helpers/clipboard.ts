import { useEffect, useRef, useState } from "react";

// The legacy path works in extension pages without a permission prompt; the async API is the fallback.
function readViaExecCommand(): string {
	try {
		const textarea = document.createElement("textarea");
		textarea.style.cssText =
			"position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;";
		document.body.append(textarea);
		textarea.focus();
		const pasted = document.execCommand("paste");
		const value = textarea.value;
		textarea.remove();

		return pasted ? value : "";
	} catch {
		return "";
	}
}

export async function readClipboardText(): Promise<string> {
	return readViaExecCommand() || ((await navigator.clipboard?.readText?.()) ?? "");
}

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
