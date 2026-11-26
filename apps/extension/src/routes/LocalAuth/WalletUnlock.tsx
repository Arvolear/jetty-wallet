import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { walletVaultClient } from "@/core/secure-vault/application/wallet-vault/client";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { UiField, UiFieldError, UiFieldLabel } from "@/ui/UiField";
import {
	UiInputGroup,
	UiInputGroupAddon,
	UiInputGroupButton,
	UiInputGroupInput,
} from "@/ui/UiInputGroup";

import arrowUpRight from "./assets/arrow-up-right.svg";
import eyeClosed from "./assets/eye-closed.svg";
import unlockGlow from "./assets/glow.svg";
import unlockHero from "./assets/hero.png";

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
		<main className="dark bg-jetty-ink text-jetty-paper relative flex size-full flex-col overflow-hidden px-6 pt-[31px] pb-[38px]">
			<div className="pointer-events-none absolute top-[-105px] left-[calc(20%+1px)] flex h-[424px] w-[431px] items-center justify-center">
				<div className="relative h-[303px] w-[322px] rotate-[-149.89deg]">
					<img
						alt=""
						className="absolute inset-[-71.22%_-67.12%] block size-auto max-w-none"
						src={unlockGlow}
					/>
				</div>
			</div>
			<form className="relative flex flex-1 flex-col items-center" onSubmit={unlock.submit}>
				<img
					alt="Jetty Wallet"
					className="ml-[25px] h-[206px] w-[292px] object-cover"
					src={unlockHero}
				/>
				<div className="mt-1 flex w-full flex-col gap-6">
					<div className="flex flex-col items-center gap-2 text-center">
						<h1 className="text-[28px] leading-normal font-medium">{title}</h1>
						<p className="text-lg leading-normal opacity-50">{statement}</p>
					</div>
					<div className="flex flex-col gap-3">
						<UnlockPasswordField unlock={unlock} disabled={disabled} onEdit={onEdit} />
						<UiButton
							type="submit"
							disabled={!unlock.isFilled || disabled}
							className={cn(
								"text-jetty-paper h-[54px] justify-between rounded-full bg-[linear-gradient(40deg,#eb4d00_20%,#f38a22_100%)] py-1 pr-1 pl-6 text-lg",
								unlock.error !== undefined && "motion-safe:animate-shake",
							)}
						>
							{unlock.isPending ? "Unlocking…" : "Unlock wallet"}
							<span className="bg-jetty-paper flex size-[46px] items-center justify-center rounded-full">
								<img alt="" className="size-6" src={arrowUpRight} />
							</span>
						</UiButton>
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

function UnlockPasswordField({
	unlock,
	disabled,
	onEdit,
}: {
	unlock: WalletUnlock;
	disabled: boolean;
	onEdit?: () => void;
}) {
	const [shown, setShown] = useState(false);
	const hasError = unlock.error !== undefined;

	return (
		<UiField data-invalid={hasError}>
			<div className="border-jetty-line has-aria-invalid:border-jetty-red relative flex h-[50px] items-center gap-2.5 rounded-full border pr-5 pl-6">
				<input
					ref={unlock.inputRef}
					id="unlock-password"
					aria-describedby={hasError ? "unlock-password-error" : undefined}
					aria-invalid={hasError}
					autoComplete="current-password"
					className="peer placeholder:text-jetty-paper/50 min-w-0 flex-1 bg-transparent text-base outline-none disabled:opacity-50"
					disabled={disabled}
					placeholder="Enter password"
					type={shown ? "text" : "password"}
					value={unlock.passphrase}
					onChange={(event) => {
						unlock.setPassphrase(event.target.value);
						unlock.clearError();
						onEdit?.();
					}}
				/>
				<label
					htmlFor="unlock-password"
					className="text-jetty-paper/50 pointer-events-none absolute top-[-9.5px] left-6 bg-[linear-gradient(28deg,#0b0503_45%,#1c0904_93%)] px-0.5 text-xs opacity-0 transition-opacity peer-focus:opacity-100 peer-[:not(:placeholder-shown)]:opacity-100"
				>
					Password
				</label>
				<button
					type="button"
					aria-label={shown ? "Hide password" : "Show password"}
					className="flex size-6 shrink-0 items-center justify-center"
					onClick={() => setShown(!shown)}
				>
					{shown ? (
						<HugeiconsIcon icon={ViewIcon} size={20} className="opacity-50" />
					) : (
						<img alt="" className="size-6" src={eyeClosed} />
					)}
				</button>
			</div>
			<UiFieldError id="unlock-password-error" className="sr-only">
				{unlock.error}
			</UiFieldError>
		</UiField>
	);
}

export function PasswordField({
	unlock,
	disabled,
	onEdit,
}: {
	unlock: WalletUnlock;
	disabled: boolean;
	onEdit?: () => void;
}) {
	const [shown, setShown] = useState(false);
	const hasError = unlock.error !== undefined;

	return (
		<UiField data-invalid={hasError}>
			<UiFieldLabel htmlFor="unlock-password">Password</UiFieldLabel>
			<UiInputGroup className="h-11">
				<UiInputGroupInput
					ref={unlock.inputRef}
					id="unlock-password"
					aria-describedby={hasError ? "unlock-password-error" : undefined}
					aria-invalid={hasError}
					autoComplete="current-password"
					disabled={disabled}
					placeholder="Enter password"
					type={shown ? "text" : "password"}
					value={unlock.passphrase}
					onChange={(event) => {
						unlock.setPassphrase(event.target.value);
						unlock.clearError();
						onEdit?.();
					}}
				/>
				<UiInputGroupAddon align="inline-end">
					<UiInputGroupButton
						aria-label={shown ? "Hide password" : "Show password"}
						size="icon-sm"
						onClick={() => setShown(!shown)}
					>
						<HugeiconsIcon icon={shown ? ViewOffSlashIcon : ViewIcon} size={18} />
					</UiInputGroupButton>
				</UiInputGroupAddon>
			</UiInputGroup>
			<UiFieldError id="unlock-password-error">{unlock.error}</UiFieldError>
		</UiField>
	);
}
