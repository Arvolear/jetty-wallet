import { Copy01Icon, Tick02Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { useCopyToClipboard } from "@/helpers/clipboard";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

const PHRASE_CLIPBOARD_MS = 60_000;

export const PHRASE_ICON_BUTTON = cn(OUTLINE_PILL, "w-[54px]");

function MnemonicCell({
	as: Cell = "div",
	index,
	children,
}: {
	as?: "div" | "label";
	index: number;
	children: ReactNode;
}) {
	return (
		<Cell className="glass bg-jetty-ink/50 text-jetty-paper/70 hover:text-jetty-paper hover:glass-strong focus-within:text-jetty-paper flex h-[37px] min-w-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium transition-colors">
			<span className="shrink-0 tabular-nums">{index + 1}.</span>
			{children}
		</Cell>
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
				<MnemonicCell key={index} as="label" index={index}>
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

export function MnemonicActions({
	phrase,
	hidden,
	onToggleHidden,
	onCopied,
	children,
}: {
	phrase: string;
	hidden: boolean;
	onToggleHidden: () => void;
	onCopied?: () => void;
	children?: ReactNode;
}) {
	const { copied, copy } = useCopyToClipboard(PHRASE_CLIPBOARD_MS);

	return (
		<div className="flex gap-1">
			<UiButton
				type="button"
				variant="outline"
				className={cn(OUTLINE_PILL, "flex-1 justify-start gap-2.5 px-6")}
				onClick={async () => {
					if (await copy(phrase)) onCopied?.();
				}}
			>
				<HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={20} />
				{copied ? "Phrase copied" : "Copy phrase"}
			</UiButton>
			<UiButton
				type="button"
				variant="outline"
				aria-label={hidden ? "Show phrase" : "Hide phrase"}
				className={PHRASE_ICON_BUTTON}
				onClick={onToggleHidden}
			>
				<HugeiconsIcon icon={hidden ? ViewOffIcon : ViewIcon} size={20} />
			</UiButton>
			{children}
		</div>
	);
}
