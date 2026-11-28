import { useState } from "react";

import { AccountAvatar } from "@/routes/App/components/AccountAvatar";
import { RenameAccountDialog } from "@/routes/App/components/RenameAccountDialog";
import { useHome } from "@/routes/App/pages/Home/HomeContext";
import {
	UiDropdownMenu,
	UiDropdownMenuContent,
	UiDropdownMenuItem,
	UiDropdownMenuRadioGroup,
	UiDropdownMenuRadioItem,
	UiDropdownMenuSeparator,
	UiDropdownMenuTrigger,
} from "@/ui/UiDropdownMenu";

export function AccountSwitcher() {
	const { accountGroup, accountGroups, renameAccount, selectAccount } = useHome();
	const [renameOpen, setRenameOpen] = useState(false);

	return (
		<>
			<UiDropdownMenu>
				<UiDropdownMenuTrigger
					aria-label="Switch account"
					className="hover:bg-jetty-paper/5 focus-visible:ring-ring/50 -mr-3 flex items-center gap-2.5 rounded-full p-3 transition-colors outline-none focus-visible:ring-3"
				>
					<span className="max-w-28 truncate text-base font-medium whitespace-nowrap">
						{accountGroup.name}
					</span>
					<AccountAvatar seed={accountGroup.id} className="size-6 shrink-0" />
				</UiDropdownMenuTrigger>
				<UiDropdownMenuContent align="end" className="min-w-48">
					<UiDropdownMenuRadioGroup value={accountGroup.id} onValueChange={selectAccount}>
						{accountGroups.map((group) => (
							<UiDropdownMenuRadioItem
								key={group.id}
								closeOnClick
								value={group.id}
								className="gap-2"
							>
								<AccountAvatar seed={group.id} className="size-5" />
								{group.name}
							</UiDropdownMenuRadioItem>
						))}
					</UiDropdownMenuRadioGroup>
					<UiDropdownMenuSeparator />
					<UiDropdownMenuItem onClick={() => setRenameOpen(true)}>
						Rename account
					</UiDropdownMenuItem>
				</UiDropdownMenuContent>
			</UiDropdownMenu>
			<RenameAccountDialog
				key={accountGroup.id}
				currentName={accountGroup.name}
				onOpenChange={setRenameOpen}
				onSubmit={(name) => renameAccount({ accountGroupId: accountGroup.id, name })}
				open={renameOpen}
			/>
		</>
	);
}
