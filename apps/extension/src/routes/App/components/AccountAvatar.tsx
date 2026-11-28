import { type GlassPattern, glassAvatarStyle } from "@jetty/theme/avatar";

import { cn } from "@/theme/utils.ts";
import { UiAvatar } from "@/ui/UiAvatar";

export function GlassAvatar({
	className,
	pattern,
	seed,
}: {
	className?: string;
	pattern: GlassPattern;
	seed: string;
}) {
	return (
		<UiAvatar className={cn("size-8", className)}>
			<span className="size-full rounded-full" style={glassAvatarStyle(seed, pattern)} />
		</UiAvatar>
	);
}

export function AccountAvatar({ className, seed }: { className?: string; seed: string }) {
	return <GlassAvatar className={className} pattern="ribs" seed={seed} />;
}
