import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "@/theme/utils.ts";

function MnemonicCell({ index, children }: { index: number; children: ReactNode }) {
	return (
		<div className="glass bg-jetty-ink/50 text-jetty-paper/70 hover:text-jetty-paper hover:glass-strong focus-within:text-jetty-paper flex h-[37px] min-w-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium transition-colors">
			<span className="shrink-0 tabular-nums">{index + 1}.</span>
			{children}
		</div>
	);
}

const GRID = "grid grid-cols-3 gap-1";

export function MnemonicDisplayGrid({
	words,
	hidden = false,
}: {
	words: string[];
	hidden?: boolean;
}) {
	return (
		<div className={GRID}>
			{words.map((word, index) => (
				// eslint-disable-next-line react/no-array-index-key -- fixed positional slots
				<MnemonicCell key={index} index={index}>
					<span className={cn("truncate", hidden && "blur-[5px] select-none")}>{word}</span>
				</MnemonicCell>
			))}
		</div>
	);
}

export type MnemonicInputGridProps = {
	words: string[];
	getInputProps: (index: number) => ComponentPropsWithRef<"input">;
	disabled?: boolean;
};

export function MnemonicInputGrid({ words, getInputProps, disabled }: MnemonicInputGridProps) {
	return (
		<div className={GRID}>
			{words.map((_, index) => (
				// eslint-disable-next-line react/no-array-index-key -- fixed positional slots
				<MnemonicCell key={index} index={index}>
					<input
						{...getInputProps(index)}
						aria-label={`Word ${index + 1}`}
						disabled={disabled}
						autoCapitalize="off"
						autoComplete="off"
						autoCorrect="off"
						className="w-full min-w-0 bg-transparent outline-none disabled:opacity-50"
						spellCheck={false}
					/>
				</MnemonicCell>
			))}
		</div>
	);
}
