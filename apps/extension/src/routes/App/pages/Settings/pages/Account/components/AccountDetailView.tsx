import {
	Delete01Icon,
	Key01Icon,
	PencilEdit01Icon,
	PlugSocketIcon,
	Shield01Icon,
	WalletRemove01Icon,
} from "@hugeicons/core-free-icons";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import { AccountAvatar } from "@/routes/App/components/AccountAvatar";
import { RenameAccountDialog } from "@/routes/App/components/RenameAccountDialog";
import {
	SETTINGS_CARD,
	SETTINGS_ROW,
	SETTINGS_ROW_SOON,
	SettingsRowArrow,
	SettingsRowLabel,
	SettingsRowSoon,
} from "@/routes/App/pages/Settings/components/SettingsRow";
import { SETTINGS_TRAIL } from "@/routes/App/pages/Settings/components/settingsTrails";
import { SECTION_LABEL } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";
import {
	UiDialog,
	UiDialogContent,
	UiDialogDescription,
	UiDialogFooter,
	UiDialogHeader,
	UiDialogTitle,
} from "@/ui/UiDialog";
import { DANGER_PILL, OUTLINE_PILL } from "@/ui/UiPrimaryButton";

type AccountDetailViewProps = {
	accountGroupId: AccountGroupId;
	accountName: string;
	canForgetWallet: boolean;
	canRemoveAccount: boolean;
	forgetError: string | null;
	isForgetting: boolean;
	isRemoving: boolean;
	onForgetWallet: () => void;
	onRemove: () => void;
	onRename: (name: string) => void;
	removeError: string | null;
};

export function AccountDetailView({
	accountGroupId,
	accountName,
	canForgetWallet,
	canRemoveAccount,
	forgetError,
	isForgetting,
	isRemoving,
	onForgetWallet,
	onRemove,
	onRename,
	removeError,
}: AccountDetailViewProps) {
	const [renameOpen, setRenameOpen] = useState(false);
	const [removeOpen, setRemoveOpen] = useState(false);
	const [forgetOpen, setForgetOpen] = useState(false);

	return (
		<Page title={<PageCrumbs current="Account" trail={SETTINGS_TRAIL} />}>
			<div className="flex flex-col gap-4 px-6 pt-1 pb-6">
				<div className="flex flex-col items-center gap-3 py-2">
					<AccountAvatar className="size-16" seed={accountGroupId} />
					<p className="max-w-full truncate text-xl font-medium">{accountName}</p>
				</div>

				<div className={SETTINGS_CARD}>
					<button className={SETTINGS_ROW} onClick={() => setRenameOpen(true)} type="button">
						<SettingsRowLabel icon={PencilEdit01Icon} label="Edit name" />
					</button>
					<Link
						className={SETTINGS_ROW}
						params={{ accountGroupId }}
						to="/app/settings/account/$accountGroupId/recovery-phrase"
					>
						<SettingsRowLabel icon={Shield01Icon} label="Reveal recovery phrase" />
						<SettingsRowArrow />
					</Link>
					<Link
						className={SETTINGS_ROW}
						params={{ accountGroupId }}
						to="/app/settings/account/$accountGroupId/connected-dapps"
					>
						<SettingsRowLabel icon={PlugSocketIcon} label="Connected dapps" />
						<SettingsRowArrow />
					</Link>
					<div className={cn(SETTINGS_ROW, SETTINGS_ROW_SOON)}>
						<SettingsRowLabel icon={Key01Icon} label="Export private key" />
						<SettingsRowSoon />
					</div>
				</div>

				{canRemoveAccount || canForgetWallet ? (
					<section className="flex flex-col gap-2">
						<h2 className={SECTION_LABEL}>Danger zone</h2>
						<div className={cn(SETTINGS_CARD, "text-jetty-red")}>
							{canRemoveAccount ? (
								<button className={SETTINGS_ROW} onClick={() => setRemoveOpen(true)} type="button">
									<SettingsRowLabel icon={Delete01Icon} label="Remove account" />
								</button>
							) : null}
							{canForgetWallet ? (
								<button className={SETTINGS_ROW} onClick={() => setForgetOpen(true)} type="button">
									<SettingsRowLabel icon={WalletRemove01Icon} label="Forget wallet" />
								</button>
							) : null}
						</div>
					</section>
				) : null}
			</div>

			<RenameAccountDialog
				currentName={accountName}
				onOpenChange={setRenameOpen}
				onSubmit={onRename}
				open={renameOpen}
			/>

			<UiDialog onOpenChange={setRemoveOpen} open={removeOpen}>
				<UiDialogContent>
					<UiDialogHeader>
						<UiDialogTitle>Remove account?</UiDialogTitle>
						<UiDialogDescription>
							This removes &ldquo;{accountName}&rdquo; from this wallet. Its funds stay recoverable
							from the wallet&apos;s recovery phrase.
						</UiDialogDescription>
					</UiDialogHeader>
					{removeError ? <p className="text-jetty-red text-center text-sm">{removeError}</p> : null}
					<UiDialogFooter>
						<UiButton
							className={cn(DANGER_PILL, "w-full")}
							disabled={isRemoving}
							onClick={onRemove}
							type="button"
							variant="outline"
						>
							{isRemoving ? "Removing…" : "Remove"}
						</UiButton>
						<UiButton
							className={cn(OUTLINE_PILL, "w-full")}
							onClick={() => setRemoveOpen(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</UiButton>
					</UiDialogFooter>
				</UiDialogContent>
			</UiDialog>

			<UiDialog onOpenChange={setForgetOpen} open={forgetOpen}>
				<UiDialogContent>
					<UiDialogHeader>
						<UiDialogTitle>Forget this wallet?</UiDialogTitle>
						<UiDialogDescription>
							This removes every account in this wallet and erases its recovery phrase from this
							device. The funds stay on-chain, but only the recovery phrase can bring them back
							here, so keep a copy before continuing.
						</UiDialogDescription>
					</UiDialogHeader>
					{forgetError ? <p className="text-jetty-red text-center text-sm">{forgetError}</p> : null}
					<UiDialogFooter>
						<UiButton
							className={cn(DANGER_PILL, "w-full")}
							disabled={isForgetting}
							onClick={onForgetWallet}
							type="button"
							variant="outline"
						>
							{isForgetting ? "Forgetting…" : "Forget wallet"}
						</UiButton>
						<UiButton
							className={cn(OUTLINE_PILL, "w-full")}
							onClick={() => setForgetOpen(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</UiButton>
					</UiDialogFooter>
				</UiDialogContent>
			</UiDialog>
		</Page>
	);
}
