import type { ReactNode } from "react";

import { OnboardingGlow } from "@/routes/Auth/components/Onboarding";
import glow from "@/routes/LocalAuth/assets/glow.svg";
import { SpinningMark } from "@/routes/LocalAuth/UnlockMark";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

const SCREEN =
	"bg-jetty-ink text-jetty-paper fixed inset-0 z-50 flex flex-col items-center justify-center overflow-clip";

function Glows() {
	return (
		<>
			<OnboardingGlow className="top-[294px] left-[-138px]" />
			<div className="pointer-events-none absolute top-[-190px] left-[calc(20%+20.4px)] flex size-[322px] items-center justify-center">
				<div className="relative h-[269px] w-[284.5px] -rotate-135">
					<img
						alt=""
						className="absolute inset-[-71.22%_-67.12%] block size-auto max-w-none"
						src={glow}
					/>
				</div>
			</div>
		</>
	);
}

/** The full-screen wait, as while a dapp request is prepared: the J turning between two glows. */
export function AppLoader({ label }: { label?: string }) {
	return (
		<output
			aria-busy
			aria-label={label ?? "Loading"}
			className={`${SCREEN} motion-safe:animate-in motion-safe:fade-in-0 gap-6 pb-[50px] duration-1000 ease-out`}
		>
			<Glows />
			<SpinningMark />
			{label ? <p className="text-muted-foreground relative text-base">{label}</p> : null}
		</output>
	);
}

/** The full-screen failure, on the loader's glows, with a way to try again. */
export function AppError({ children, title }: { children: ReactNode; title: string }) {
	return (
		<div className={`${SCREEN} gap-8 px-6 text-center`} role="alert">
			<Glows />
			<div className="relative flex flex-col gap-2">
				<h1 className="text-2xl font-medium">{title}</h1>
				<p className="text-muted-foreground text-base text-balance">{children}</p>
			</div>
			<UiPrimaryButton className="relative" onClick={() => window.location.reload()} type="button">
				Try again
			</UiPrimaryButton>
		</div>
	);
}
