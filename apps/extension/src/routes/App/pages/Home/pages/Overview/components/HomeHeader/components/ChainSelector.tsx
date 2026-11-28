import { useHome } from "@/routes/App/pages/Home/HomeContext";
import { cn } from "@/theme/utils.ts";
import {
	UiDropdownMenu,
	UiDropdownMenuContent,
	UiDropdownMenuRadioGroup,
	UiDropdownMenuRadioItem,
	UiDropdownMenuTrigger,
} from "@/ui/UiDropdownMenu";

import chevronDown from "../../../../../assets/chevron-down.svg";

function ChainDot({ chainId }: { chainId: string }) {
	let hash = 0;

	for (let index = 0; index < chainId.length; index += 1) {
		hash = (Math.imul(hash, 31) + chainId.charCodeAt(index)) | 0;
	}

	return (
		<span
			className="size-2 shrink-0 rounded-full"
			style={{ backgroundColor: `hsl(${Math.abs(hash) % 360} 65% 50%)` }}
		/>
	);
}

export function ChainSelector() {
	const { chain, chains, selectChain } = useHome();

	return (
		<UiDropdownMenu>
			<UiDropdownMenuTrigger
				className={cn(
					"glass glass-strong bg-jetty-ink/35 flex min-w-0 items-center gap-2 rounded-full px-4 py-3",
					"text-sm font-medium whitespace-nowrap uppercase transition-colors hover:bg-jetty-paper/5",
					"focus-visible:ring-ring/50 outline-none focus-visible:ring-3",
				)}
			>
				<span className="bg-jetty-green size-2 shrink-0 rounded-full" />
				<span className="truncate">{chain.name}</span>
				<img alt="" className="size-3.5" src={chevronDown} />
			</UiDropdownMenuTrigger>
			<UiDropdownMenuContent align="start" className="min-w-44">
				<UiDropdownMenuRadioGroup value={chain.id} onValueChange={selectChain}>
					{chains.map((option) => (
						<UiDropdownMenuRadioItem
							key={option.id}
							closeOnClick
							value={option.id}
							className="gap-2"
						>
							<ChainDot chainId={option.id} />
							{option.name}
						</UiDropdownMenuRadioItem>
					))}
				</UiDropdownMenuRadioGroup>
			</UiDropdownMenuContent>
		</UiDropdownMenu>
	);
}
