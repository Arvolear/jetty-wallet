import { useEffect, useState } from "react";

import type { ConfirmationRenderer } from "@/common/Confirmation";
import { ConfirmationActions, ConfirmationLayout } from "@/common/Confirmation/ConfirmationLayout";
import { CARD_ROW, ConfirmationSection } from "@/common/Confirmation/ConfirmationParts";
import { requestBackground } from "@/core/extension-rpc";
import { hostOf } from "@/helpers/formatters";
import { cn } from "@/theme/utils.ts";
import { UiCheckbox } from "@/ui/UiCheckbox";
import { UiPageSpinner } from "@/ui/UiSpinner";

import type {
	DappConnectAccount,
	DappConnectConfirmationData,
	DappConnectConfirmationResult,
} from "./connectConfirmation";
import {
	DAPP_CONNECT_CONFIRMATION_KIND,
	DAPP_CONNECT_LIST_ACCOUNTS_METHOD,
	isDappConnectConfirmationData,
} from "./connectConfirmation";
import { PRE_APPROVABLE_METHODS } from "./methodPolicyPresentation";

type Props = {
	data: DappConnectConfirmationData;
	onConfirm: (result: DappConnectConfirmationResult) => void;
	onDecline: () => void;
};

export function DappConnectConfirmation({ data, onConfirm, onDecline }: Props) {
	const preApprovable = PRE_APPROVABLE_METHODS.filter((method) => data.methods.includes(method.id));
	const [accounts, setAccounts] = useState<DappConnectAccount[]>(data.accounts);
	const [accountsError, setAccountsError] = useState<string | null>(null);
	const [loadingAccounts, setLoadingAccounts] = useState(data.accounts.length === 0);
	const [grantedAccounts, setGrantedAccounts] = useState<Set<string>>(() =>
		defaultGrantedAccounts(data.accounts),
	);
	const [grantedMethods, setGrantedMethods] = useState<Set<string>>(
		() => new Set(preApprovable.map((method) => method.id)),
	);

	useEffect(() => {
		if (data.accounts.length > 0) return;

		let active = true;

		requestBackground<DappConnectAccount[]>(DAPP_CONNECT_LIST_ACCOUNTS_METHOD)
			.then((fetched) => {
				if (!active) return;

				setAccounts(fetched);
				setGrantedAccounts(defaultGrantedAccounts(fetched));
				setLoadingAccounts(false);
			})
			.catch((error) => {
				if (!active) return;

				setAccountsError(toErrorMessage(error));
				setLoadingAccounts(false);
			});

		return () => {
			active = false;
		};
	}, [data.accounts.length]);

	const toggleAccount = (id: string, checked: boolean) => {
		setGrantedAccounts((current) => withToggle(current, id, checked));
	};

	const toggleMethod = (id: string, checked: boolean) => {
		setGrantedMethods((current) => withToggle(current, id, checked));
	};

	return (
		<ConfirmationLayout
			origin={data.origin}
			network={data.networks.join(", ")}
			title={`Connect to ${hostOf(data.origin) ?? data.origin}`}
			statement="The dapp sees the accounts you choose. Every payment and signature still needs approval."
			footer={
				<ConfirmationActions
					confirmLabel="Connect"
					canConfirm={grantedAccounts.size > 0}
					onReject={onDecline}
					onConfirm={() =>
						onConfirm({
							grantedAccountGroupIds: [...grantedAccounts],
							grantedMethods: [...grantedMethods],
						})
					}
				/>
			}
		>
			<ConfirmationSection title="Accounts">
				{loadingAccounts && <UiPageSpinner className="py-4" />}
				{accountsError !== null && (
					<SectionMessage className="text-jetty-red opacity-100">{accountsError}</SectionMessage>
				)}
				{!loadingAccounts && accountsError === null && accounts.length === 0 && (
					<SectionMessage>No accounts available.</SectionMessage>
				)}
				{accounts.map((account) => (
					<CheckRow
						key={account.id}
						id={`connect-account-${account.id}`}
						label={account.name}
						aside={accountTag(account)}
						checked={grantedAccounts.has(account.id)}
						onCheckedChange={(checked) => toggleAccount(account.id, checked)}
					/>
				))}
			</ConfirmationSection>
			{preApprovable.length > 0 && (
				<ConfirmationSection title="Allow without approval">
					{preApprovable.map((method) => (
						<CheckRow
							key={method.id}
							id={`connect-perm-${method.id}`}
							label={method.label}
							note={method.description}
							checked={grantedMethods.has(method.id)}
							onCheckedChange={(checked) => toggleMethod(method.id, checked)}
						/>
					))}
				</ConfirmationSection>
			)}
		</ConfirmationLayout>
	);
}

function CheckRow({
	id,
	label,
	note,
	aside,
	checked,
	onCheckedChange,
}: {
	id: string;
	label: string;
	note?: string;
	aside?: string;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
}) {
	return (
		<label
			htmlFor={id}
			className={cn(
				CARD_ROW,
				"hover:bg-jetty-paper/5 grid cursor-pointer grid-cols-[24px_1fr_auto] items-center gap-x-3 gap-y-1 transition-colors",
			)}
		>
			<UiCheckbox
				id={id}
				className="justify-self-center"
				checked={checked}
				onCheckedChange={(next) => onCheckedChange(next === true)}
			/>
			<span className="truncate text-base font-medium opacity-90">{label}</span>
			{aside === undefined ? <span /> : <span className="text-sm opacity-50">{aside}</span>}
			{note !== undefined && (
				<span className="col-start-2 col-end-4 text-sm opacity-50">{note}</span>
			)}
		</label>
	);
}

function SectionMessage({ className, children }: { className?: string; children: string }) {
	return <p className={cn("py-3 text-sm opacity-50", className)}>{children}</p>;
}

function accountTag(account: DappConnectAccount): string | undefined {
	if (account.isCurrent) return "Current";
	if (account.isConnected) return "Connected";
	return undefined;
}

export const dappConnectConfirmationRenderer: ConfirmationRenderer = {
	kind: DAPP_CONNECT_CONFIRMATION_KIND,
	render: ({ onConfirm, onDecline, request }) =>
		isDappConnectConfirmationData(request.data) ? (
			<DappConnectConfirmation data={request.data} onConfirm={onConfirm} onDecline={onDecline} />
		) : null,
};

function defaultGrantedAccounts(accounts: DappConnectAccount[]): Set<string> {
	return new Set(
		accounts
			.filter((account) => account.isCurrent || account.isConnected)
			.map((account) => account.id),
	);
}

function toErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function withToggle(current: Set<string>, id: string, checked: boolean): Set<string> {
	const next = new Set(current);

	if (checked) {
		next.add(id);
	} else {
		next.delete(id);
	}

	return next;
}
