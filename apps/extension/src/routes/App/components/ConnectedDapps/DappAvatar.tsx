import { GlassAvatar } from "@/routes/App/components/AccountAvatar";

export function DappAvatar({ className, seed }: { className?: string; seed: string }) {
	return <GlassAvatar className={className} pattern="rings" seed={seed} />;
}
