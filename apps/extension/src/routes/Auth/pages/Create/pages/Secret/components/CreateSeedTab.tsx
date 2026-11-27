import {
	Copy01Icon,
	RefreshIcon,
	Tick02Icon,
	ViewIcon,
	ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useMemo, useState } from "react";

import { MnemonicDisplayGrid } from "@/common/MnemonicGrid";
import { keyManagerSecretMaterial } from "@/core/key-manager/secret-material";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";
import { UiPrimaryButton, OUTLINE_PILL } from "@/ui/UiPrimaryButton";

import { OnboardingBack, OnboardingFooter } from "../../../../../components/Onboarding";
import { useAuthCreateContext } from "../../../index";
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";

const CREATE_STEPS = ["reveal", "verify"] as const;
type CreateStep = (typeof CREATE_STEPS)[number];

const VERIFY_WORD_COUNT = 3;

export function CreateSeedTab({ onComplete }: { onComplete: (mnemonic: string) => void }) {
	const { generated: mnemonic, regenerate } = useAuthCreateContext();
	const words = useMemo(() => keyManagerSecretMaterial.splitMnemonicWords(mnemonic), [mnemonic]);

	const [stepIndex, setStepIndex] = useState(0);
	const [copiedPhrase, setCopiedPhrase] = useState<string | null>(null);
	const step = CREATE_STEPS[stepIndex];
	const prefersReducedMotion = useReducedMotion();

	const goToStep = (next: CreateStep) => setStepIndex(CREATE_STEPS.indexOf(next));

	const stepContent: Record<CreateStep, ReactNode> = {
		reveal: (
			<RevealStep
				words={words}
				mnemonic={mnemonic}
				hasCopied={copiedPhrase === mnemonic}
				onCopied={() => setCopiedPhrase(mnemonic)}
				onNext={() => goToStep("verify")}
				onRegenerate={regenerate}
			/>
		),
		verify: (
			<VerifyStep
				words={words}
				onBack={() => goToStep("reveal")}
				onComplete={() => onComplete(mnemonic)}
			/>
		),
	};

	const motionProps = prefersReducedMotion
		? { animate: { opacity: 1 }, exit: { opacity: 0 }, initial: { opacity: 0 } }
		: {
				animate: { opacity: 1, x: 0 },
				exit: { opacity: 0, x: -16 },
				initial: { opacity: 0, x: 16 },
				transition: { duration: 0.18, ease: "easeOut" as const },
			};

	return (
		<AnimatePresence initial={false} mode="wait">
			<motion.div key={step} className="flex flex-1 flex-col gap-4" {...motionProps}>
				{stepContent[step]}
			</motion.div>
		</AnimatePresence>
	);
}

function RevealStep({
	words,
	mnemonic,
	hasCopied,
	onCopied,
	onNext,
	onRegenerate,
}: {
	words: string[];
	mnemonic: string;
	hasCopied: boolean;
	onCopied: () => void;
	onNext: () => void;
	onRegenerate: () => void;
}) {
	const [hidden, setHidden] = useState(false);
	const { copied, copy } = useCopyToClipboard();

	return (
		<>
			<MnemonicDisplayGrid words={words} hidden={hidden} />

			<OnboardingFooter>
				<div className="flex gap-1">
					<UiButton
						type="button"
						variant="outline"
						className={cn(OUTLINE_PILL, "flex-1 justify-start gap-2.5 px-6")}
						onClick={async () => {
							if (await copy(mnemonic)) onCopied();
						}}
					>
						<HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={20} />
						{copied ? "Phrase copied" : "Copy phrase"}
					</UiButton>
					<UiButton
						type="button"
						variant="outline"
						aria-label={hidden ? "Show phrase" : "Hide phrase"}
						className={cn(OUTLINE_PILL, "w-[54px]")}
						onClick={() => setHidden((value) => !value)}
					>
						<HugeiconsIcon icon={hidden ? ViewOffIcon : ViewIcon} size={20} />
					</UiButton>
					<UiButton
						type="button"
						variant="outline"
						aria-label="New phrase"
						className={cn(OUTLINE_PILL, "w-[54px]")}
						onClick={onRegenerate}
					>
						<HugeiconsIcon icon={RefreshIcon} size={20} />
					</UiButton>
				</div>
				<UiPrimaryButton type="button" disabled={!hasCopied} onClick={onNext}>
					I saved the phrase
				</UiPrimaryButton>
			</OnboardingFooter>
		</>
	);
}

function VerifyStep({
	words,
	onBack,
	onComplete,
}: {
	words: string[];
	onBack: () => void;
	onComplete: () => void;
}) {
	const positions = useMemo(() => pickRandomPositions(VERIFY_WORD_COUNT, words.length), [words]);
	const [answers, setAnswers] = useState<Record<number, string>>({});

	const isMatched = (position: number) =>
		answers[position]?.trim().toLowerCase() === words[position];
	const allMatched = positions.every(isMatched);

	return (
		<>
			<p className="text-center text-sm opacity-50">
				Enter the requested words to confirm the phrase is saved.
			</p>

			<div className="flex flex-col gap-2">
				{positions.map((position) => (
					<label
						key={position}
						className="glass bg-jetty-ink/50 flex h-[50px] items-center gap-3 rounded-full pr-5 pl-6"
					>
						<span className="w-16 shrink-0 text-base tabular-nums opacity-50">
							Word {position + 1}
						</span>
						<input
							value={answers[position] ?? ""}
							autoCapitalize="off"
							autoComplete="off"
							autoCorrect="off"
							className="min-w-0 flex-1 bg-transparent text-base outline-none"
							spellCheck={false}
							onChange={(event) =>
								setAnswers((current) => ({ ...current, [position]: event.target.value }))
							}
						/>
						<HugeiconsIcon
							icon={Tick02Icon}
							size={20}
							className={cn("text-jetty-orange shrink-0", !isMatched(position) && "opacity-0")}
						/>
					</label>
				))}
			</div>

			<OnboardingFooter>
				<div className="flex gap-1">
					<OnboardingBack onClick={onBack} />
					<UiPrimaryButton
						type="button"
						className="flex-1"
						disabled={!allMatched}
						onClick={onComplete}
					>
						Continue
					</UiPrimaryButton>
				</div>
			</OnboardingFooter>
		</>
	);
}

function pickRandomPositions(count: number, max: number): number[] {
	const pool = Array.from({ length: max }, (_, index) => index);

	for (let index = 0; index < count; index += 1) {
		const swapWith = index + randomInt(max - index);
		[pool[index], pool[swapWith]] = [pool[swapWith], pool[index]];
	}

	return pool.slice(0, count).toSorted((left, right) => left - right);
}

function randomInt(maxExclusive: number): number {
	const buffer = new Uint32Array(1);
	crypto.getRandomValues(buffer);

	return buffer[0] % maxExclusive;
}
