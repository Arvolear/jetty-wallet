import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { cn } from "@/theme/utils.ts";

function Spinner({
	className,
	...props
}: Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon">) {
	return (
		<output aria-label="Loading" className="inline-flex">
			<HugeiconsIcon
				icon={Loading03Icon}
				aria-hidden="true"
				className={cn("size-4 animate-spin", className)}
				{...props}
			/>
		</output>
	);
}

function PageSpinner({ className }: { className?: string }) {
	return (
		<div className={cn("flex size-full items-center justify-center", className)}>
			<Spinner className="size-6" />
		</div>
	);
}

export { PageSpinner as UiPageSpinner, Spinner as UiSpinner };
