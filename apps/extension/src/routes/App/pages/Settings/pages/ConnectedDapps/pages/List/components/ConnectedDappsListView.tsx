import { Link } from "@tanstack/react-router";

import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import { ConnectedDappRows, DappIdentity } from "@/routes/App/components/ConnectedDapps";
import {
	SETTINGS_CARD,
	SETTINGS_ROW,
	SettingsRowArrow,
} from "@/routes/App/pages/Settings/components/SettingsRow";
import { accountTrail } from "@/routes/App/pages/Settings/components/settingsTrails";
import { SECTION_LABEL } from "@/theme/surfaces";
import { UiPageSpinner } from "@/ui/UiSpinner";

export function ConnectedDappsListView({
	accountGroupId,
	accountName,
	dapps,
	isError,
	isLoading,
}: {
	accountGroupId: AccountGroupId;
	accountName: string;
	dapps: ConnectedDappView[];
	isError: boolean;
	isLoading: boolean;
}) {
	return (
		<Page title={<PageCrumbs current="Connected dapps" trail={accountTrail(accountGroupId)} />}>
			{isLoading ? (
				<UiPageSpinner className="pointer-events-none fixed inset-0" />
			) : (
				<div className="flex flex-col gap-2 px-6 pt-1 pb-6">
					<h2 className={SECTION_LABEL}>{accountName}</h2>
					<DappRows accountGroupId={accountGroupId} dapps={dapps} isError={isError} />
				</div>
			)}
		</Page>
	);
}

function DappRows({
	accountGroupId,
	...rows
}: {
	accountGroupId: AccountGroupId;
	dapps: ConnectedDappView[];
	isError: boolean;
}) {
	return (
		<ConnectedDappRows
			{...rows}
			isLoading={false}
			className={SETTINGS_CARD}
			renderRow={(dapp) => (
				<Link
					key={dapp.sessionId}
					className={SETTINGS_ROW}
					params={{ accountGroupId, dappKey: dapp.sessionId }}
					to="/app/settings/account/$accountGroupId/connected-dapps/$dappKey"
				>
					<DappIdentity className="flex-1" dapp={dapp} />
					<SettingsRowArrow />
				</Link>
			)}
		/>
	);
}
