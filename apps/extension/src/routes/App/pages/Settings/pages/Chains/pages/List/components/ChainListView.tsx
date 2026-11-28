import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import {
	SettingsRowArrow,
	SettingsRowSoon,
} from "@/routes/App/pages/Settings/components/SettingsRow";
import { SEGMENTED_LIST, SEGMENTED_TAB } from "@/theme/surfaces";
import { UiTabs, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";

type ChainGroupView = {
	chains: ChainRecord[];
	id: string;
	name: string;
};

/** Protocols on the way, shown as disabled tabs. */
const UPCOMING_GROUPS = ["Bitcoin"];

export function ChainListView({ groups }: { groups: ChainGroupView[] }) {
	const [groupId, setGroupId] = useState(groups[0]?.id);
	const group = groups.find((candidate) => candidate.id === groupId);

	return (
		<Page
			title={<PageCrumbs current="Networks" trail={[{ label: "Settings", to: "/app/settings" }]} />}
		>
			<div className="flex flex-col gap-4 px-6 pt-3 pb-6">
				<UiTabs value={groupId} onValueChange={(value) => setGroupId(value as string)}>
					<UiTabsList className={SEGMENTED_LIST}>
						{groups.map(({ id, name }) => (
							<UiTabsTrigger key={id} className={SEGMENTED_TAB} value={id}>
								{name}
							</UiTabsTrigger>
						))}
						{UPCOMING_GROUPS.map((name) => (
							<UiTabsTrigger key={name} className={SEGMENTED_TAB} disabled value={name}>
								{name}
								<SettingsRowSoon />
							</UiTabsTrigger>
						))}
					</UiTabsList>
				</UiTabs>

				{group ? (
					<>
						<div className="flex flex-col gap-1">
							{group.chains.map((chain) => (
								<Link
									key={chain.id}
									className="group hover:bg-jetty-paper/5 flex items-center gap-2.5 rounded-xl py-2 pr-4 pl-3 transition-colors"
									params={{ chainId: chain.id }}
									to="/app/settings/chains/$chainId"
								>
									<span className="flex-1 truncate text-base font-medium opacity-90 transition-opacity group-hover:opacity-100">
										{chain.name}
									</span>
									<SettingsRowArrow />
								</Link>
							))}
						</div>
						<Link
							aria-label={`Add a ${group.name} network`}
							className="mx-auto flex size-10 items-center justify-center rounded-full bg-[linear-gradient(43deg,#eb4d00_20%,#f38a22_100%)] transition-[filter] hover:brightness-110"
							search={{ group: group.id }}
							to="/app/settings/chains/add"
						>
							<HugeiconsIcon icon={Add01Icon} size={20} />
						</Link>
					</>
				) : null}
			</div>
		</Page>
	);
}
