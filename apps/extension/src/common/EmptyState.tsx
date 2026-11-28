import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

/** A quiet placeholder for a list with nothing in it yet, or one that failed to load. */
export function EmptyState({
	icon,
	note,
	title,
}: {
	icon: IconSvgElement;
	note?: string;
	title: string;
}) {
	return (
		<div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
			<span className="glass bg-jetty-paper/5 flex size-12 items-center justify-center rounded-full">
				<HugeiconsIcon className="opacity-60" icon={icon} size={22} />
			</span>
			<div className="flex flex-col gap-1">
				<p className="text-base font-medium">{title}</p>
				{note ? <p className="text-muted-foreground text-sm text-balance">{note}</p> : null}
			</div>
		</div>
	);
}
