import { cn } from "@/theme/utils.ts";
import { UiAvatar } from "@/ui/UiAvatar";

/** A seeded mulberry32, so each account always draws the same avatar. */
function randomFromSeed(seed: string) {
	let state = 0;

	for (let index = 0; index < seed.length; index += 1) {
		state = (Math.imul(state, 31) + seed.charCodeAt(index)) | 0;
	}

	return (min: number, max: number) => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

		return min + (((value ^ (value >>> 14)) >>> 0) / 4294967296) * (max - min);
	};
}

/** A warm glow seen through fluted glass, its light, ribs and tint varied by the seed. */
function avatarStyle(seed: string) {
	const random = randomFromSeed(seed);
	const x = random(40, 75);
	const y = random(25, 65);
	const rib = random(6, 10);
	const tilt = random(-12, 12);
	const hue = random(-5, 14);

	return {
		backgroundImage: [
			`repeating-linear-gradient(${90 + tilt}deg, rgb(0 0 0 / 0.2) 0%, rgb(255 255 255 / 0.1) ${rib * 0.45}%, rgb(0 0 0 / 0.04) ${rib * 0.8}%, rgb(0 0 0 / 0.2) ${rib}%)`,
			`radial-gradient(ellipse 50% 75% at ${x}% ${y}%, #fde36a 0%, #f6a23a 25%, #e85a1f 55%, #c8381a 80%, #a52810 100%)`,
		].join(", "),
		filter: `hue-rotate(${hue}deg)`,
	};
}

export function AccountAvatar({ className, seed }: { className?: string; seed: string }) {
	return (
		<UiAvatar className={cn("size-8", className)}>
			<span className="size-full rounded-full" style={avatarStyle(seed)} />
		</UiAvatar>
	);
}
