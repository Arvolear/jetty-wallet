import * as React from "react";

import { cn } from "@/theme/utils.ts";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
	return (
		<textarea
			data-slot="textarea"
			className={cn(
				"glass-input placeholder:text-muted-foreground focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:ring-destructive/20 dark:disabled:bg-input/80 dark:aria-invalid:ring-destructive/40 flex field-sizing-content w-full text-base transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 min-h-[50px] rounded-[25px] px-6 py-[13px]",
				className,
			)}
			{...props}
		/>
	);
}

export { Textarea as UiTextarea };
