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
