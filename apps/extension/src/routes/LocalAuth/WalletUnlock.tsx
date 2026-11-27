import { useMutation } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { walletVaultClient } from "@/core/secure-vault/application/wallet-vault/client";
import { cn } from "@/theme/utils";
import { UiField, UiFieldError } from "@/ui/UiField";
import { UiPasswordInput } from "@/ui/UiPasswordInput";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import unlockGlow from "./assets/glow.svg";
import { UnlockMark } from "./UnlockMark";

export type WalletUnlock = ReturnType<typeof usePasswordEntry>;

export function useWalletUnlock(onUnlocked?: () => void) {
	return usePasswordEntry(async (passphrase) => {
		const status = await walletVaultClient.unlock({ passphrase });

		if (!status.isUnlocked) throw new Error("Could not unlock the wallet.");

		onUnlocked?.();
	});
}

/** A password field whose value goes to the background to be checked, then cleared once accepted. */
export function usePasswordEntry(check: (passphrase: string) => Promise<void>) {
	const inputRef = useRef<HTMLInputElement | null>(null);
	const [passphrase, setPassphrase] = useState("");
	const mutation = useMutation({
		mutationFn: check,
		onSuccess: () => setPassphrase(""),
	});

	useEffect(() => {
		if (!mutation.isError) return;

		inputRef.current?.focus();
		inputRef.current?.select();
	}, [mutation.isError]);

	return {
		clearError: mutation.reset,
		error: mutation.error?.message,
		inputRef,
		isFilled: passphrase.length > 0,
		isPending: mutation.isPending,
		passphrase,
		setPassphrase,
		submit: (event?: FormEvent) => {
			event?.preventDefault();
			if (passphrase.length === 0 || mutation.isPending) return;

			mutation.reset();
			mutation.mutate(passphrase);
		},
	};
}

export type UnlockSecondaryAction = { label: string; onClick: () => void; disabled?: boolean };

export function UnlockScreen({
	unlock,
	title,
	statement,
	disabled,
	onEdit,
	notices,
	secondary,
}: {
	unlock: WalletUnlock;
	title: ReactNode;
	statement: string;
	disabled: boolean;
	onEdit?: () => void;
	notices?: ReactNode;
	secondary?: UnlockSecondaryAction;
}) {
	return (
		<main className="dark bg-jetty-ink text-jetty-paper relative flex size-full flex-col overflow-hidden px-6 pt-[31px] pb-[25px]">
			<div className="pointer-events-none absolute top-[-105px] left-[calc(20%+1.4px)] flex h-[424px] w-[431px] items-center justify-center">
				<div className="relative h-[303px] w-[322px] rotate-[-149.89deg]">
					<img
						alt=""
						className="absolute inset-[-71.22%_-67.12%] block size-auto max-w-none"
						src={unlockGlow}
					/>
				</div>
			</div>
			<form className="relative flex flex-1 flex-col items-center" onSubmit={unlock.submit}>
				<UnlockMark />
				<div className="mt-1 flex w-full flex-col gap-6">
					<div className="flex flex-col items-center gap-2 text-center">
						<h1 className="text-[28px] leading-normal font-medium">{title}</h1>
						<p className="text-lg leading-normal opacity-50">{statement}</p>
					</div>
					<div className="flex flex-col gap-3">
						<PasswordField unlock={unlock} disabled={disabled} onEdit={onEdit} quietError />
						<UiPrimaryButton
							type="submit"
							disabled={!unlock.isFilled || disabled}
							className={cn(unlock.error !== undefined && "motion-safe:animate-shake")}
						>
							{unlock.isPending ? "Unlocking…" : "Unlock wallet"}
						</UiPrimaryButton>
					</div>
				</div>
			</form>
			<div className="relative mb-3 text-center text-sm leading-5 empty:hidden">{notices}</div>
			{secondary && (
				<button
					type="button"
					className="relative mx-auto text-lg leading-normal opacity-50 transition-opacity hover:opacity-80 disabled:pointer-events-none"
					disabled={secondary.disabled}
					onClick={secondary.onClick}
				>
					{secondary.label}
				</button>
			)}
		</main>
	);
}

/** The password pill both unlock forms use, focused as soon as it appears. */
export function PasswordField({
	unlock,
	disabled,
	onEdit,
	quietError = false,
}: {
	unlock: WalletUnlock;
	disabled: boolean;
	onEdit?: () => void;
	/** Leaves the error to the red rim, for screen readers only. */
	quietError?: boolean;
}) {
	const hasError = unlock.error !== undefined;

	useEffect(() => {
		const focus = () => unlock.inputRef.current?.focus();

		focus();
		// The popup can mount before its window takes focus, which drops the first call.
		window.addEventListener("focus", focus, { once: true });

		return () => window.removeEventListener("focus", focus);
	}, [unlock.inputRef]);

	return (
		<UiField data-invalid={hasError}>
			<UiPasswordInput
				ref={unlock.inputRef}
				id="unlock-password"
				label="Password"
				aria-describedby={hasError ? "unlock-password-error" : undefined}
				aria-invalid={hasError}
				autoComplete="current-password"
				disabled={disabled}
				placeholder="Enter password"
				value={unlock.passphrase}
				onChange={(event) => {
					unlock.setPassphrase(event.target.value);
					unlock.clearError();
					onEdit?.();
				}}
			/>
			<UiFieldError
				id="unlock-password-error"
				className={quietError ? "sr-only" : "text-jetty-red px-6"}
			>
				{unlock.error}
			</UiFieldError>
		</UiField>
	);
}
