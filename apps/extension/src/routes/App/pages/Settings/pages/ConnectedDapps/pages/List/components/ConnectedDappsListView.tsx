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
			<div className="flex flex-col gap-2 px-6 pt-1 pb-6">
				<h2 className={SECTION_LABEL}>{accountName}</h2>
				<DappRows
					accountGroupId={accountGroupId}
					dapps={dapps}
					isError={isError}
					isLoading={isLoading}
				/>
			</div>
		</Page>
	);
}

function pluralize(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function DappRows({
	accountGroupId,
	...rows
}: {
	accountGroupId: AccountGroupId;
	dapps: ConnectedDappView[];
	isError: boolean;
	isLoading: boolean;
}) {
	return (
		<ConnectedDappRows
			{...rows}
			className={SETTINGS_CARD}
			row={(dapp, key) => (
				<Link
					key={key}
					className={SETTINGS_ROW}
					params={{ accountGroupId, dappKey: key }}
					to="/app/settings/account/$accountGroupId/connected-dapps/$dappKey"
				>
					<DappIdentity
						className="flex-1"
						dapp={dapp}
						secondary={[
							pluralize(dapp.methods.length, "method"),
							pluralize(dapp.chains.length, "network"),
						].join(" · ")}
					/>
					<SettingsRowArrow />
				</Link>
			)}
		/>
	);
}
