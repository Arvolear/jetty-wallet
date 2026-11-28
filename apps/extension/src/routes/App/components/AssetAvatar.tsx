import { cn } from "@/theme/utils.ts";

/** A dark coin with a coloured rim, its hue fixed by the asset ID, so assets never look like account or dapp avatars. */
export function AssetAvatar({
	className,
	id,
	symbol,
}: {
	className?: string;
	id: string;
	symbol?: string;
}) {
	const hue = [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 0);
	const face = `oklch(0.24 0.05 ${hue})`;

	return (
		<span
			aria-hidden="true"
			className={cn(
				"flex size-10 shrink-0 items-center justify-center rounded-full text-base font-medium",
				className,
			)}
			style={{
				background: `radial-gradient(circle closest-side, ${face} 80%, currentColor 82% 88%, ${face} 90%)`,
				color: `oklch(0.8 0.12 ${hue})`,
			}}
		>
			{symbol?.charAt(0) ?? "?"}
		</span>
	);
}
