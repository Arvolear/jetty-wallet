import type { ComponentProps } from "react";

import { cn } from "@/theme/utils.ts";

function Field({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			data-slot="field"
			className={cn(
				"group/field data-[invalid=true]:text-destructive flex w-full flex-col gap-2 *:w-full [&>.sr-only]:w-auto",
				className,
			)}
			{...props}
		/>
	);
}

function FieldError({ className, children, ...props }: ComponentProps<"div">) {
	if (!children) return null;

	return (
		<div
			role="alert"
			data-slot="field-error"
			className={cn("text-destructive text-sm font-normal", className)}
			{...props}
		>
			{children}
		</div>
	);
}

export { Field as UiField, FieldError as UiFieldError };
