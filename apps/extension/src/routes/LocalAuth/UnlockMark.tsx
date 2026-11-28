import { useEffect, useRef } from "react";

import unlockHero from "./assets/hero.png";

/** How far, in degrees, the J turns toward a cursor at the window's edge. */
const MAX_TURN = 25;
const MAX_TILT = 16;
/** Sideways cursor speed, in pixels per millisecond, that sets off a full spin. */
const SPIN_SPEED = 10;
const SPIN_MS = 800;
/** The J is this many 1px-deep copies stacked front to back, the ones behind darker to read as its edge. */
const DEPTH_LAYERS = 10;
const EDGE_BRIGHTNESS = 0.7;

/** The hero J, turning toward the cursor and spinning once when the cursor moves fast. */
export function UnlockMark() {
	const spinRef = useRef<HTMLDivElement | null>(null);
	const markRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const spinner = spinRef.current;
		const mark = markRef.current;

		if (!spinner || !mark || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		let lastMoveAt: number | null = null;
		let spinning = false;

		const onMove = (event: PointerEvent) => {
			const x = event.clientX / window.innerWidth - 0.5;
			const y = event.clientY / window.innerHeight - 0.5;
			// The first move after the cursor enters counts the whole trip outside, so it has no speed.
			const speed =
				lastMoveAt === null
					? 0
					: Math.abs(event.movementX) / Math.max(1, event.timeStamp - lastMoveAt);

			lastMoveAt = event.timeStamp;
			mark.style.transform = `rotateY(${x * 2 * MAX_TURN}deg) rotateX(${-y * 2 * MAX_TILT}deg)`;

			if (spinning || speed < SPIN_SPEED) return;

			spinning = true;
			spinner
				.animate(
					[
						{ transform: "rotateY(0deg)" },
						{ transform: `rotateY(${Math.sign(event.movementX) * 360}deg)` },
					],
					{ duration: SPIN_MS, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
				)
				.finished.finally(() => {
					spinning = false;
				});
		};
		const onLeave = () => {
			lastMoveAt = null;
			mark.style.transform = "";
		};

		window.addEventListener("pointermove", onMove);
		document.documentElement.addEventListener("pointerleave", onLeave);

		return () => {
			window.removeEventListener("pointermove", onMove);
			document.documentElement.removeEventListener("pointerleave", onLeave);
		};
	}, []);

	return (
		<div className="[perspective:500px]">
			<div ref={spinRef} className="[transform-style:preserve-3d]">
				<div
					ref={markRef}
					className="relative h-[206px] w-[290.79px] transition-transform duration-300 ease-out will-change-transform [transform-style:preserve-3d]"
				>
					<MarkLayers />
				</div>
			</div>
		</div>
	);
}

/** The hero J turning on the spot, for screens that wait. */
export function SpinningMark() {
	return (
		<div className="[perspective:500px]">
			<div className="motion-safe:animate-mark-spin relative h-[206px] w-[290.79px] will-change-transform [transform-style:preserve-3d]">
				<MarkLayers />
			</div>
		</div>
	);
}

function MarkLayers() {
	return Array.from({ length: DEPTH_LAYERS }, (_, layer) => (
		<img
			key={layer}
			alt={layer === 0 ? "Jetty Wallet" : ""}
			aria-hidden={layer > 0}
			className="absolute inset-0 size-full object-cover"
			src={unlockHero}
			style={{
				filter: layer === 0 ? undefined : `brightness(${EDGE_BRIGHTNESS})`,
				transform: `translateZ(${-layer}px)`,
			}}
		/>
	));
}
