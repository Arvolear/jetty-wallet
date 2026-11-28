import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";

export const SETTINGS_TRAIL = [{ label: "Settings", to: "/app/settings" }] as const;

export const NETWORKS_TRAIL = [
	...SETTINGS_TRAIL,
	{ label: "Networks", to: "/app/settings/chains" },
] as const;

export const accountTrail = (accountGroupId: AccountGroupId) =>
	[
		...SETTINGS_TRAIL,
		{ label: "Account", params: { accountGroupId }, to: "/app/settings/account/$accountGroupId" },
	] as const;

export const connectedDappsTrail = (accountGroupId: AccountGroupId) =>
	[
		...accountTrail(accountGroupId),
		{
			label: "Dapps",
			params: { accountGroupId },
			to: "/app/settings/account/$accountGroupId/connected-dapps",
		},
	] as const;
