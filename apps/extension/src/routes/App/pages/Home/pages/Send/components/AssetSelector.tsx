import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { AssetAvatar } from "@/routes/App/components/AssetAvatar";
import { FIELD_PILL } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import {
	UiDropdownMenu,
	UiDropdownMenuContent,
	UiDropdownMenuRadioGroup,
	UiDropdownMenuRadioItem,
	UiDropdownMenuTrigger,
} from "@/ui/UiDropdownMenu";

import type { SendableAsset } from "../model";

const SELECTOR = cn(FIELD_PILL, "gap-2.5 pr-6 pl-1.5");

export function AssetSelector({
	assets,
	onSelect,
	selected,
}: {
	assets: SendableAsset[];
	onSelect: (rawAssetId: string) => void;
	selected: SendableAsset | null;
}) {
	if (assets.length <= 1) {
		return (
			<div className={SELECTOR}>
				<AssetAvatar
					className="size-[34px]"
					id={selected?.rawAssetId ?? ""}
					symbol={selected?.symbol}
				/>
				<span>{selected?.symbol ?? "—"}</span>
				{selected ? <span className="truncate text-sm opacity-50">{selected.name}</span> : null}
			</div>
		);
	}

	return (
		<UiDropdownMenu>
			<UiDropdownMenuTrigger
				className={cn(SELECTOR, "hover:bg-jetty-paper/5 data-popup-open:bg-jetty-paper/10")}
			>
				<AssetAvatar
					className="size-[34px]"
					id={selected?.rawAssetId ?? ""}
					symbol={selected?.symbol}
				/>
				<span className="flex-1 truncate text-left">{selected?.symbol ?? "Select asset"}</span>
				<HugeiconsIcon icon={ArrowDown01Icon} size={20} />
			</UiDropdownMenuTrigger>
			<UiDropdownMenuContent
				align="start"
				className="bg-jetty-paper/10 rounded-2xl p-0 shadow-none"
				sideOffset={8}
			>
				<UiDropdownMenuRadioGroup value={selected?.rawAssetId} onValueChange={onSelect}>
					{assets.map((asset) => (
						<UiDropdownMenuRadioItem
							key={asset.rawAssetId}
							closeOnClick
							value={asset.rawAssetId}
							className="border-muted-foreground/50 data-highlighted:bg-jetty-paper/5 focus:bg-jetty-paper/5 gap-3 rounded-none border-b py-2 pr-6 pl-1.5 last:border-b-0 [&_[data-slot$=indicator]]:right-6"
						>
							<AssetAvatar className="size-[34px]" id={asset.rawAssetId} symbol={asset.symbol} />
							<span className="text-base font-medium">{asset.symbol}</span>
							<span className="truncate text-sm opacity-50">{asset.name}</span>
						</UiDropdownMenuRadioItem>
					))}
				</UiDropdownMenuRadioGroup>
			</UiDropdownMenuContent>
		</UiDropdownMenu>
	);
}
