import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { MnemonicActions, MnemonicDisplayGrid } from "@/common/MnemonicGrid";
import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import { accountTrail } from "@/routes/App/pages/Settings/components/settingsTrails";
import { PrimaryArrow, primaryLink } from "@/ui/UiPrimaryButton";

type RecoveryPhraseViewProps = {
	accountGroupId: AccountGroupId;
	phrase: string;
};

export function RecoveryPhraseView({ accountGroupId, phrase }: RecoveryPhraseViewProps) {
	const [hidden, setHidden] = useState(true);
	const words = phrase.trim().split(/\s+/u);

	return (
		<Page
			title={<PageCrumbs current="Recovery phrase" trail={accountTrail(accountGroupId)} />}
			footer={
				<Link
					className={primaryLink()}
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

				<MnemonicActions
					phrase={phrase}
					hidden={hidden}
					onToggleHidden={() => setHidden((value) => !value)}
				/>
			</div>
		</Page>
	);
}
