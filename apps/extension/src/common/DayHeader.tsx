import { cn } from "@/theme/utils";

/** An activity group's label with a rule running to the edge, as "Today". */
export function DayHeader({ className, label }: { className?: string; label: string }) {
	return (
		<div className={cn("flex items-center gap-1", className)}>
			<p className="py-0.5 pr-1 pl-4 text-[13px] opacity-50">{label}</p>
			<span className="bg-jetty-line h-px flex-1" />
		</div>
	);
}
