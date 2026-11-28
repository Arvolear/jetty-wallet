import { glassAvatarStyle } from "@jetty/theme/avatar";

import { cn } from "@/lib/utils";

export function IdentityAvatar({ seed, className }: { seed: string; className?: string }) {
	return (
		<div
			data-slot="identity-avatar"
			aria-hidden="true"
			className={cn("size-12 shrink-0 rounded-full", className)}
			style={glassAvatarStyle(seed || "jetty", "ribs")}
		/>
	);
}
