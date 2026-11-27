import {
	Add01Icon,
	ArrowRight01Icon,
	GlobalIcon,
	Moon02Icon,
	Shield01Icon,
	SquareLock01Icon,
	Timer02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

import type { AccountGroupRecord } from "@/core/accounts/application/account-registry/model/account-group";
import type { AccountGroupId } from "@/core/accounts/application/account-registry/model/identifiers";
import { AccountAvatar } from "@/routes/App/components/AccountAvatar";
import { AppGlow } from "@/routes/App/components/AppGlow";
import { SETTINGS_CHIP, SettingsRowSoon } from "@/routes/App/pages/Settings/components/SettingsRow";
import { SECTION_LABEL } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiScrollArea } from "@/ui/UiScrollArea";
import {
	UiSelect,
	UiSelectContent,
	UiSelectItem,
	UiSelectTrigger,
	UiSelectValue,
} from "@/ui/UiSelect/base";
import { UiSwitch } from "@/ui/UiSwitch";

const AUTO_LOCK_OPTIONS: { label: string; minutes: number }[] = [
	{ label: "5 mins", minutes: 5 },
	{ label: "15 mins", minutes: 15 },
	{ label: "30 mins", minutes: 30 },
	{ label: "1 hour", minutes: 60 },
	{ label: "Never", minutes: 0 },
];

const CARD = "glass bg-jetty-ink/60 flex flex-col overflow-hidden rounded-2xl";
const ROW =
	"group border-jetty-line flex w-full items-center gap-3 border-b py-3 pr-4 pl-3 text-left last:border-b-0 disabled:pointer-events-none";

type Icon = ComponentProps<typeof HugeiconsIcon>["icon"];

/** A row's icon and label, which brighten while the row is hovered. */
function RowLabel({ icon, label }: { icon: Icon; label: string }) {
	return (
		<span className="flex h-[26px] flex-1 items-center gap-3 opacity-90 transition-opacity group-hover:opacity-100">
			<HugeiconsIcon className="shrink-0" icon={icon} size={20} />
			<span className="text-base font-medium">{label}</span>
		</span>
	);
}

type SettingsRootViewProps = {
	accountGroups: AccountGroupRecord[];
	autoLockMinutes: number;
	isLocking: boolean;
	onAutoLockChange: (minutes: number) => void;
	onLock: () => void;
	onSwitch: (accountGroupId: AccountGroupId) => void;
	selectedAccountGroupId: AccountGroupId | null;
};

export function SettingsRootView({
	accountGroups,
	autoLockMinutes,
	isLocking,
	onAutoLockChange,
	onLock,
	onSwitch,
	selectedAccountGroupId,
}: SettingsRootViewProps) {
	return (
		<div className="relative size-full overflow-hidden">
			<AppGlow />
			<UiScrollArea className="relative size-full">
				<div className="flex flex-col gap-4 px-6 pt-[23px] pb-[calc(var(--bar-space,0px)+24px)]">
					<section className="flex flex-col gap-2">
						<h1 className={SECTION_LABEL}>Settings</h1>
						<div className={CARD}>
							<button className={ROW} disabled={isLocking} onClick={onLock} type="button">
								<RowLabel icon={SquareLock01Icon} label="Lock wallet" />
							</button>
							<Row>
								<label className="contents" htmlFor="settings-auto-lock">
									<RowLabel icon={Timer02Icon} label="Auto-lock" />
								</label>
								<UiSelect
									items={AUTO_LOCK_OPTIONS.map(({ label, minutes }) => ({ label, value: minutes }))}
									value={autoLockMinutes}
									onValueChange={(minutes) => onAutoLockChange(minutes as number)}
								>
									<UiSelectTrigger
										id="settings-auto-lock"
										size="sm"
										className={cn(
											SETTINGS_CHIP,
											"data-[size=sm]:h-auto data-[size=sm]:rounded-lg data-[size=sm]:pr-2 data-[size=sm]:pl-2 data-[size=sm]:text-xs [&_svg]:size-3",
										)}
									>
										<UiSelectValue />
									</UiSelectTrigger>
									<UiSelectContent align="end" alignItemWithTrigger={false} className="w-auto">
										{AUTO_LOCK_OPTIONS.map((option) => (
											<UiSelectItem key={option.minutes} value={option.minutes}>
												{option.label}
											</UiSelectItem>
										))}
									</UiSelectContent>
								</UiSelect>
							</Row>
							<Link className={ROW} to="/app/settings/chains">
								<RowLabel icon={GlobalIcon} label="Networks" />
								<HugeiconsIcon
									className="opacity-50 transition-opacity group-hover:opacity-100"
									icon={ArrowRight01Icon}
									size={18}
								/>
							</Link>
							<Row className="pointer-events-none opacity-50 [&>span:first-child]:opacity-50">
								<RowLabel icon={Shield01Icon} label="Change password" />
								<SettingsRowSoon />
							</Row>
						</div>
						<div className={CARD}>
							<Row>
								<label className="contents" htmlFor="settings-dark-mode">
									<RowLabel icon={Moon02Icon} label="Dark mode" />
								</label>
								<UiSwitch id="settings-dark-mode" checked disabled />
							</Row>
						</div>
					</section>

					<section className="flex flex-col gap-2">
						<div className="flex items-center justify-between">
							<h2 className={SECTION_LABEL}>Accounts</h2>
							<Link
								className="text-jetty-orange flex items-center gap-1.5 px-4 text-[13px] font-medium transition-[filter] hover:brightness-125"
								to="/app/settings/add-account"
							>
								<HugeiconsIcon icon={Add01Icon} size={14} />
								Add
							</Link>
						</div>
						<div className="flex flex-col gap-2">
							{accountGroups.map((group) => (
								<AccountRow
									key={group.id}
									group={group}
									onSwitch={onSwitch}
									selected={group.id === selectedAccountGroupId}
								/>
							))}
						</div>
					</section>
				</div>
			</UiScrollArea>
		</div>
	);
}

function Row({ className, children }: { className?: string; children: ReactNode }) {
	return <div className={cn(ROW, className)}>{children}</div>;
}

function AccountRow({
	group,
	onSwitch,
	selected,
}: {
	group: AccountGroupRecord;
	onSwitch: (accountGroupId: AccountGroupId) => void;
	selected: boolean;
}) {
	const isImported = group.metadata?.imported === true;
	const details = {
		params: { accountGroupId: group.id },
		to: "/app/settings/account/$accountGroupId",
	} as const;

	return (
		<div className="group flex items-center gap-2 py-1 pr-4 pl-3">
			<Link {...details} className="flex min-w-0 flex-1 items-center gap-2.5">
				<AccountAvatar className="size-8 shrink-0" seed={group.id} />
				<span className="truncate text-base font-medium opacity-90 transition-opacity group-hover:opacity-100">
					{group.name}
				</span>
				{isImported ? (
					<span className="bg-secondary shrink-0 rounded-full px-2 pt-1 pb-[5px] text-xs font-medium opacity-70">
						Imported
					</span>
				) : null}
			</Link>
			{selected ? (
				<span aria-label="Selected" className="size-2 shrink-0 rounded-full bg-[#43d69b]" />
			) : (
				<button className={SETTINGS_CHIP} onClick={() => onSwitch(group.id)} type="button">
					Switch
				</button>
			)}
			<Link
				{...details}
				aria-label={`Open ${group.name} settings`}
				className="opacity-50 transition-opacity group-hover:opacity-100"
			>
				<HugeiconsIcon icon={ArrowRight01Icon} size={14} />
			</Link>
		</div>
	);
}
