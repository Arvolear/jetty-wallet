import { CheckmarkCircle02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import { useCopyToClipboard } from "@/helpers/clipboard";
import { GLASS_CARD } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";

type UiCopyButtonProps = {
	value: string;
	label?: string;
	className?: string;
	children?: ReactNode | ((copied: boolean) => ReactNode);
};

export function UiCopyButton({ value, label = "Copy", className, children }: UiCopyButtonProps) {
	const { copied, copy } = useCopyToClipboard();

	return (
		<button className={className} onClick={() => void copy(value)} type="button">
			{typeof children === "function"
				? children(copied)
				: (children ?? (
						<>
							<HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} size={18} />
							{copied ? "Copied" : label}
						</>
					))}
		</button>
	);
}

export function UiCopyCard({
	value,
	label,
	className,
	textClassName,
}: {
	value: string;
	label?: string;
	className?: string;
	textClassName?: string;
}) {
	return (
		<UiCopyButton
			className={cn(
				GLASS_CARD,
				"hover:bg-jetty-paper/5 flex items-start gap-3 px-4 py-3 text-left transition-colors",
				className,
			)}
			value={value}
		>
			{(copied) => (
				<>
					<span
						aria-label={label}
						className={cn("min-w-0 flex-1 font-mono text-sm break-all", textClassName)}
					>
						{value}
					</span>
					<HugeiconsIcon
						className="mt-0.5 size-4 shrink-0 opacity-50"
						icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
					/>
				</>
			)}
		</UiCopyButton>
	);
}
