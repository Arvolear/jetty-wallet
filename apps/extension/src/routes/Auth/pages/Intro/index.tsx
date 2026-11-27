import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { IN_TAB, openInTab } from "@/helpers/surface";
import { UnlockMark } from "@/routes/LocalAuth/UnlockMark";
import { cn } from "@/theme/utils";
import { UiButtonVariants } from "@/ui/UiButton/base";
import { PRIMARY_LAYOUT, PrimaryArrow, OUTLINE_PILL } from "@/ui/UiPrimaryButton";

import { OnboardingGlow } from "../../components/Onboarding";

/** Onboarding needs room, so from the popup it carries on in a tab. */
function OnboardingLink({
	outline = false,
	mode,
	children,
}: {
	outline?: boolean;
	mode?: "import";
	children: ReactNode;
}) {
	return (
		<Link
			className={cn(
				UiButtonVariants({ size: "cta", variant: outline ? "outline" : "default" }),
				PRIMARY_LAYOUT,
				outline && OUTLINE_PILL,
			)}
			search={{ mode }}
			to="/auth/create"
			onClick={(event) => {
				if (IN_TAB) return;

				event.preventDefault();
				openInTab(mode ? `/auth/create?mode=${mode}` : "/auth/create");
			}}
		>
			{children}
			<PrimaryArrow outline={outline} />
		</Link>
	);
}

export function AuthIntroPage() {
	return (
		<main className="bg-jetty-ink text-jetty-paper relative flex size-full flex-col items-center overflow-clip px-6 pt-[31px] pb-[25px]">
			<OnboardingGlow className="top-[99px] left-[-135px]" />
			<UnlockMark />
			<div className="relative mt-1 flex flex-col items-center gap-2 text-center">
				<h1 className="text-[28px] font-medium">
					Welcome to <span className="font-light italic">Jetty Wallet</span>
				</h1>
				<p className="text-lg text-balance opacity-60">
					The go-to Simplicity wallet for Liquid and Bitcoin.
				</p>
			</div>
			<div className="relative mt-auto flex w-full flex-col gap-2">
				<OnboardingLink outline mode="import">
					Import wallet
				</OnboardingLink>
				<OnboardingLink>Create wallet</OnboardingLink>
			</div>
		</main>
	);
}
