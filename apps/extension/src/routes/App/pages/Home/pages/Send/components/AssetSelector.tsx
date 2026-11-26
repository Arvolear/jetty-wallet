import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { cn } from "@/theme/utils.ts";
import {
	UiDropdownMenu,
	UiDropdownMenuContent,
	UiDropdownMenuRadioGroup,
	UiDropdownMenuRadioItem,
	UiDropdownMenuTrigger,
} from "@/ui/UiDropdownMenu";

import type { SendableAsset } from "../model";

function AssetGlyph({ symbol }: { symbol: string }) {
	return (
		<span className="bg-secondary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium">
			{symbol.charAt(0)}
		</span>
	);
}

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
			<div className="glass flex h-[50px] items-center gap-3 rounded-full pr-6 pl-2 text-base">
				<AssetGlyph symbol={selected?.symbol ?? "?"} />
				<span className="font-medium">{selected?.symbol ?? "—"}</span>
				{selected ? <span className="truncate text-[13px] opacity-40">{selected.name}</span> : null}
			</div>
		);
	}

	return (
		<UiDropdownMenu>
			<UiDropdownMenuTrigger
				className={cn(
					"glass flex h-[50px] items-center justify-between gap-2 rounded-full pr-5 pl-2 text-base transition-colors",
					"hover:bg-accent aria-expanded:bg-accent",
				)}
			>
				<span className="flex min-w-0 items-center gap-3">
					<AssetGlyph symbol={selected?.symbol ?? "?"} />
					<span className="font-medium">{selected?.symbol ?? "Select asset"}</span>
				</span>
				<HugeiconsIcon icon={ArrowDown01Icon} size={16} className="text-muted-foreground" />
			</UiDropdownMenuTrigger>
			<UiDropdownMenuContent align="start" className="min-w-56">
				<UiDropdownMenuRadioGroup value={selected?.rawAssetId} onValueChange={onSelect}>
					{assets.map((asset) => (
						<UiDropdownMenuRadioItem
							key={asset.rawAssetId}
							closeOnClick
							value={asset.rawAssetId}
							className="gap-2"
						>
							<AssetGlyph symbol={asset.symbol} />
							<span className="font-medium">{asset.symbol}</span>
							<span className="text-muted-foreground truncate text-xs">{asset.name}</span>
						</UiDropdownMenuRadioItem>
					))}
				</UiDropdownMenuRadioGroup>
			</UiDropdownMenuContent>
		</UiDropdownMenu>
	);
}
