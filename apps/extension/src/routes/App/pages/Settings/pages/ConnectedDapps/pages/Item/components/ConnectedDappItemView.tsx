import type { ReactNode } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import type { ConnectedDappView } from "@/core/dapp-sessions/model";
import { WALLET_METHOD_PRESENTATION } from "@/core/extension-background/dapp-authorization/methodPolicyPresentation";
import { DappAvatar } from "@/routes/App/components/ConnectedDapps/DappAvatar";
import { SETTINGS_CARD, SETTINGS_CHIP } from "@/routes/App/pages/Settings/components/SettingsRow";
import { connectedDappsTrail } from "@/routes/App/pages/Settings/components/settingsTrails";
import { LIST_SUBTITLE, SECTION_LABEL } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { DANGER_PILL } from "@/ui/UiPrimaryButton";
import { UiSwitch } from "@/ui/UiSwitch";

type ConnectedDappItemViewProps = {
	accountGroupId: AccountGroupId;
	accountName: string;
	dapp: ConnectedDappView;
	isRevoking: boolean;
	onRevoke: () => void;
	onToggleMethod: (method: string, silent: boolean) => void;
	settingMethod: string | null;
};

export function ConnectedDappItemView({
	accountGroupId,
	accountName,
	dapp,
	isRevoking,
	onRevoke,
	onToggleMethod,
	settingMethod,
}: ConnectedDappItemViewProps) {
	return (
		<Page
			title={<PageCrumbs current={dapp.label} trail={connectedDappsTrail(accountGroupId)} />}
			footer={
				<UiButton
					aria-label={`Disconnect ${dapp.label}`}
					className={cn(DANGER_PILL, "w-full")}
					disabled={isRevoking}
					onClick={onRevoke}
					type="button"
					variant="outline"
				>
					{isRevoking ? "Disconnecting…" : "Disconnect"}
				</UiButton>
			}
		>
			<div className="flex flex-col gap-4 px-6 pt-1 pb-6">
				<div className="flex flex-col items-center gap-1 py-2 text-center">
					<DappAvatar className="mb-2 size-16" seed={dapp.url ?? dapp.label} />
					<p className="max-w-full truncate text-xl font-medium">{dapp.label}</p>
					<p className={cn(LIST_SUBTITLE, "max-w-full")}>
						{dapp.url ?? "WalletConnect"} · {accountName}
					</p>
				</div>

				{dapp.transport === "walletconnect" ? (
					<p className={cn(SETTINGS_CARD, "p-4 text-sm opacity-70")}>
						Connected through WalletConnect, so every request opens a confirmation.
					</p>
				) : (
					<MethodPolicy dapp={dapp} onToggleMethod={onToggleMethod} settingMethod={settingMethod} />
				)}
			</div>
		</Page>
	);
}

const METHOD_ROW = "border-jetty-line flex items-center gap-3 border-b px-4 py-3 last:border-b-0";

function MethodText({ label, description }: { label: string; description: string }) {
	return (
		<span className="flex min-w-0 flex-1 flex-col">
			<span className="text-base font-medium opacity-90">{label}</span>
			<span className="text-[13px] leading-[18px] opacity-40">{description}</span>
		</span>
	);
}

function PolicySection({
	title,
	hint,
	children,
}: {
	title: string;
	hint: string;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-2">
			<div className="flex flex-col gap-0.5">
				<h3 className={cn(SECTION_LABEL, "opacity-90")}>{title}</h3>
				<p className="px-4 text-[13px] leading-[18px] opacity-40">{hint}</p>
			</div>
			<ul className={SETTINGS_CARD}>{children}</ul>
		</section>
	);
}

function MethodPolicy({
	dapp,
	onToggleMethod,
	settingMethod,
}: {
	dapp: ConnectedDappView;
	onToggleMethod: (method: string, silent: boolean) => void;
	settingMethod: string | null;
}) {
	const surface = new Set(dapp.methods);
	const reads = WALLET_METHOD_PRESENTATION.filter(
		(method) => method.preApprovable && surface.has(method.id),
	);
	const writes = WALLET_METHOD_PRESENTATION.filter(
		(method) => !method.preApprovable && surface.has(method.id),
	);

	return (
		<>
			{reads.length > 0 ? (
				<PolicySection
					title="Allowed without approval"
					hint="The dapp reads these without opening a confirmation. Switch one off to approve each request."
				>
					{reads.map((method) => (
						<li key={method.id} className={METHOD_ROW}>
							<MethodText label={method.label} description={method.description} />
							<UiSwitch
								aria-label={`Allow ${method.label} without approval`}
								checked={dapp.methodPolicy[method.id] === true}
								className="shrink-0"
								disabled={settingMethod === method.id}
								onCheckedChange={(checked) => onToggleMethod(method.id, checked)}
							/>
						</li>
					))}
				</PolicySection>
			) : null}

			{writes.length > 0 ? (
				<PolicySection
					title="Needs approval"
					hint="Every request opens a confirmation. These can never be allowed in advance."
				>
					{writes.map((method) => (
						<li key={method.id} className={METHOD_ROW}>
							<MethodText label={method.label} description={method.description} />
							<span className={cn(SETTINGS_CHIP, "pointer-events-none")}>Each time</span>
						</li>
					))}
				</PolicySection>
			) : null}
		</>
	);
}
