import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import glow from "@/routes/LocalAuth/assets/glow.svg";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";

/** The warm glow that rises from the lower left of the onboarding screens. */
export function OnboardingGlow({ className }: { className: string }) {
	return (
		<div
			className={cn(
				"pointer-events-none absolute flex h-[401px] w-[389px] items-center justify-center",
				className,
			)}
		>
			<div className="relative h-[303px] w-[322px] rotate-[71.64deg]">
				<img
					alt=""
					className="absolute inset-[-71.22%_-67.12%] block size-auto max-w-none"
					src={glow}
				/>
			</div>
		</div>
	);
}

const STEP_COUNT = 2;

export function OnboardingStep({
	flow,
	step,
	title,
	description,
	children,
}: {
	flow: string;
	step: number;
	title: string;
	description: string;
	children: ReactNode;
}) {
	return (
		<main className="bg-jetty-ink text-jetty-paper relative flex size-full flex-col overflow-clip px-6 pt-[23px] pb-[25px]">
			<OnboardingGlow className="top-[219px] left-[-122px] opacity-35" />
			<header className="relative flex items-center justify-between px-4 py-0.5 text-[13px]">
				<span className="uppercase opacity-50">{flow}</span>
				<span aria-label={`Step ${step} of ${STEP_COUNT}`}>
					{Array.from({ length: STEP_COUNT }, (_, index) => (
						<span key={index} className={cn(index + 1 !== step && "opacity-30")}>
							{String(index + 1).padStart(2, "0")}
							{index + 1 < STEP_COUNT && "/"}
						</span>
					))}
				</span>
			</header>
			<div className="relative mt-6 flex flex-col gap-2 text-center">
				<h1 className="text-2xl font-medium">{title}</h1>
				<p className="text-sm opacity-50">{description}</p>
			</div>
			<div className="relative mt-6 flex min-h-0 flex-1 flex-col">{children}</div>
		</main>
	);
}

/** The bottom row: a pill of actions above the step's primary button. */
export function OnboardingFooter({ children }: { children: ReactNode }) {
	return <div className="mt-auto flex flex-col gap-2 pt-4">{children}</div>;
}

export const OUTLINE_PILL = "glass-strong h-[54px] text-lg font-normal";

export function OnboardingBack({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
	return (
		<UiButton
			type="button"
			variant="outline"
			aria-label="Back"
			className={cn(OUTLINE_PILL, "w-[54px]")}
			disabled={disabled}
			onClick={onClick}
		>
			<HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
		</UiButton>
	);
}
