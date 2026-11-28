import { Copy01Icon, Tick02Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { MnemonicDisplayGrid } from "@/common/MnemonicGrid";
import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import { accountTrail } from "@/routes/App/pages/Settings/components/settingsTrails";
import { cn } from "@/theme/utils.ts";
import { UiButton, UiButtonVariants } from "@/ui/UiButton/base";
import { OUTLINE_PILL, PRIMARY_LAYOUT, PrimaryArrow } from "@/ui/UiPrimaryButton";

type RecoveryPhraseViewProps = {
	accountGroupId: AccountGroupId;
	phrase: string;
};

const CLIPBOARD_CLEAR_MS = 60_000;

export function RecoveryPhraseView({ accountGroupId, phrase }: RecoveryPhraseViewProps) {
	const [hidden, setHidden] = useState(true);
	const [copied, setCopied] = useState(false);
	const onClipboard = useRef(false);
	const words = phrase.trim().split(/\s+/u);

	// Leaving the page or a minute passing wipes the phrase from the clipboard, as far as the browser allows.
	const clearClipboard = () => {
		if (!onClipboard.current) return;

		onClipboard.current = false;
		void navigator.clipboard?.writeText("").catch(() => undefined);
	};

	useEffect(() => clearClipboard, []);

	const handleCopy = () => {
		setCopied(true);
		onClipboard.current = true;
		void navigator.clipboard?.writeText(phrase).catch(() => undefined);
		globalThis.setTimeout(clearClipboard, CLIPBOARD_CLEAR_MS);
		globalThis.setTimeout(() => setCopied(false), 1500);
	};

	return (
		<Page
			title={<PageCrumbs current="Recovery phrase" trail={accountTrail(accountGroupId)} />}
			footer={
				<Link
					className={cn(UiButtonVariants({ size: "cta" }), PRIMARY_LAYOUT)}
					params={{ accountGroupId }}
					to="/app/settings/account/$accountGroupId"
				>
					Done
					<PrimaryArrow />
				</Link>
			}
		>
			<div className="flex flex-col gap-4 px-6 pt-1 pb-6">
				<p className="text-sm opacity-50">
					Never share the phrase. Anyone with the phrase controls the funds, and without the phrase
					a lost wallet can&apos;t be recovered.
				</p>

				<MnemonicDisplayGrid words={words} hidden={hidden} />

				<div className="flex gap-1">
					<UiButton
						type="button"
						variant="outline"
						className={cn(OUTLINE_PILL, "flex-1 justify-start gap-2.5 px-6")}
						onClick={handleCopy}
					>
						<HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={20} />
						{copied ? "Phrase copied" : "Copy phrase"}
					</UiButton>
					<UiButton
						type="button"
						variant="outline"
						aria-label={hidden ? "Show phrase" : "Hide phrase"}
						className={cn(OUTLINE_PILL, "w-[54px]")}
						onClick={() => setHidden((value) => !value)}
					>
						<HugeiconsIcon icon={hidden ? ViewOffIcon : ViewIcon} size={20} />
					</UiButton>
				</div>
			</div>
		</Page>
	);
}
