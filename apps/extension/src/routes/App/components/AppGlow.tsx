import glow from "../pages/Home/assets/glow.svg";

/** The warm glow behind the top left of the home and settings screens. */
export function AppGlow() {
	return (
		<div className="pointer-events-none absolute top-10 -left-[103px] flex h-[373px] w-[351px] items-center justify-center">
			<div className="relative h-[351px] w-[373px] rotate-90">
				<img alt="" className="absolute inset-[-61.49%_-57.95%] block max-w-none" src={glow} />
			</div>
		</div>
	);
}
