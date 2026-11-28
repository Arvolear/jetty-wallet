import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";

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

/** The trail of screens above this one, as SETTINGS > NETWORKS > LIQUID. */
export function PageCrumbs({
	current,
	trail,
}: {
	current: string;
	trail: readonly (LinkProps & { label: string })[];
}) {
	return (
		<nav
			aria-label="Breadcrumb"
			className="flex min-w-0 items-center gap-1.5 py-0.5 pl-4 text-[13px] font-bold uppercase"
		>
			{trail.map(({ label, ...link }) => (
				<Fragment key={label}>
					<Link {...link} className="shrink-0 opacity-50 transition-opacity hover:opacity-100">
						{label}
					</Link>
					<HugeiconsIcon
						aria-hidden
						className="shrink-0 opacity-50"
						icon={ArrowRight01Icon}
						size={14}
					/>
				</Fragment>
			))}
			<h1 className="truncate">{current}</h1>
		</nav>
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
