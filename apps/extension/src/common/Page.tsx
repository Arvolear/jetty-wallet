import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/theme/utils";
import { UiScrollArea } from "@/ui/UiScrollArea";

type PageHeaderProps = {
	back?: LinkProps & { label: string };
	title: ReactNode;
	aside?: ReactNode;
};

export function PageHeader({ back, title, aside }: PageHeaderProps) {
	return (
		<header className="flex shrink-0 items-center gap-3 px-6 pt-[23px] pb-3">
			{back && (
				<Link
					{...back}
					aria-label={back.label}
					className="bg-card hover:bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full transition-colors"
				>
					<HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
				</Link>
			)}
			<div className="flex min-w-0 flex-1 items-center gap-2">
				{typeof title === "string" ? (
					<h1 className="truncate text-lg font-medium">{title}</h1>
				) : (
					title
				)}
			</div>
			{aside}
		</header>
	);
}

export function Page({
	footer,
	children,
	...header
}: PageHeaderProps & { footer?: ReactNode; children: ReactNode }) {
	return (
		<div
			className={cn("flex size-full min-h-0 flex-col", footer !== undefined && "pb-(--bar-space)")}
		>
			<PageHeader {...header} />
			<UiScrollArea className="min-h-0 flex-1">
				{footer === undefined ? <div className="pb-(--bar-space)">{children}</div> : children}
			</UiScrollArea>
			{footer !== undefined && <div className="shrink-0 px-6 pt-3 pb-6">{footer}</div>}
		</div>
	);
}
