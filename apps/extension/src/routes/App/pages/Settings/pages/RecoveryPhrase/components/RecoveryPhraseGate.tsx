import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import { accountTrail } from "@/routes/App/pages/Settings/components/settingsTrails";
import { PasswordField, type WalletUnlock } from "@/routes/LocalAuth/WalletUnlock";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

const FORM_ID = "reveal-recovery-phrase";

export function RecoveryPhraseGate({
	accountGroupId,
	entry,
}: {
	accountGroupId: AccountGroupId;
	entry: WalletUnlock;
}) {
	return (
		<Page
			title={<PageCrumbs current="Recovery phrase" trail={accountTrail(accountGroupId)} />}
			footer={
				<UiPrimaryButton disabled={!entry.isFilled || entry.isPending} form={FORM_ID} type="submit">
					{entry.isPending ? "Checking…" : "Show recovery phrase"}
				</UiPrimaryButton>
			}
		>
			<form className="flex flex-col gap-6 px-6 pt-1 pb-6" id={FORM_ID} onSubmit={entry.submit}>
				<p className="text-sm opacity-50">
					Enter the password to show the recovery phrase. Make sure nobody can see the screen.
				</p>
				<PasswordField unlock={entry} disabled={entry.isPending} />
			</form>
		</Page>
	);
}
