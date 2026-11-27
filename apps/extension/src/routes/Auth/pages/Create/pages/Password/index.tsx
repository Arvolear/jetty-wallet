import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";

import { walletVaultClient } from "@/core/secure-vault/application/wallet-vault/client";
import { MIN_PASSPHRASE_LENGTH } from "@/core/secure-vault/types";
import { cn } from "@/theme/utils";
import { UiPasswordInput } from "@/ui/UiPasswordInput";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

import {
	OnboardingBack,
	OnboardingFooter,
	OnboardingStep,
} from "../../../../components/Onboarding";
import { useAuthCreateContext } from "../../index";

type PasswordForm = { passphrase: string; confirmPassphrase: string };

/** A password rule: a dot while pending, a tick once met, red once broken. */
function Rule({ met, broken, children }: { met: boolean; broken: boolean; children: string }) {
	return (
		<li
			className={cn(
				"flex items-center gap-2.5 text-sm font-light italic",
				broken ? "text-jetty-red" : "opacity-50",
			)}
		>
			{met ? (
				<HugeiconsIcon icon={Tick02Icon} size={14} />
			) : (
				<span className="mx-[5px] size-1 rounded-full bg-current" />
			)}
			{children}
		</li>
	);
}

export function AuthCreatePasswordPage() {
	const navigate = useNavigate();
	const { importedSeed, seedMaterial } = useAuthCreateContext();
	const { formState, handleSubmit, register, reset, watch } = useForm<PasswordForm>({
		defaultValues: { passphrase: "", confirmPassphrase: "" },
	});
	const { passphrase, confirmPassphrase } = watch();

	const createVaultMutation = useMutation({
		mutationFn: (values: PasswordForm) =>
			walletVaultClient.create({ seedMaterial, passphrase: values.passphrase }),
		onSuccess: () => {
			reset();
			void navigate({ to: "/app" });
		},
	});

	const longEnough = passphrase.length >= MIN_PASSPHRASE_LENGTH;
	const tooShort = !longEnough && passphrase.length > 0 && !!formState.touchedFields.passphrase;
	const mismatch =
		confirmPassphrase.length > 0 &&
		confirmPassphrase !== passphrase &&
		!!formState.touchedFields.confirmPassphrase;
	const canSubmit =
		longEnough && confirmPassphrase === passphrase && !createVaultMutation.isPending;

	const fieldProps = (name: keyof PasswordForm) => ({
		...register(name, { onChange: () => createVaultMutation.reset() }),
		autoComplete: "new-password",
		disabled: createVaultMutation.isPending,
	});

	if (!seedMaterial) {
		return <Navigate replace to="/auth/create" />;
	}

	return (
		<OnboardingStep
			flow={importedSeed ? "Import wallet" : "Create wallet"}
			step={2}
			title="Create password"
			description="Set a password to unlock the wallet on this device"
		>
			<form
				className="flex flex-1 flex-col gap-4"
				onSubmit={handleSubmit((values) => {
					if (canSubmit) createVaultMutation.mutate(values);
				})}
			>
				<div className="flex flex-col gap-2">
					<UiPasswordInput
						{...fieldProps("passphrase")}
						id="create-vault-passphrase"
						label="Password"
						aria-invalid={tooShort}
						placeholder="Enter password"
					/>
					<UiPasswordInput
						{...fieldProps("confirmPassphrase")}
						id="create-vault-confirm-passphrase"
						label="Confirm password"
						aria-invalid={mismatch}
						placeholder="Confirm password"
					/>
				</div>

				<ul className="flex flex-col gap-2 px-4 py-1">
					<Rule met={longEnough} broken={tooShort}>
						{`At least ${MIN_PASSPHRASE_LENGTH} characters`}
					</Rule>
					{mismatch && (
						<Rule met={false} broken>
							Passwords don't match
						</Rule>
					)}
					{createVaultMutation.error && (
						<Rule met={false} broken>
							{createVaultMutation.error.message}
						</Rule>
					)}
				</ul>

				<OnboardingFooter>
					<div className="flex gap-1">
						<OnboardingBack
							disabled={createVaultMutation.isPending}
							onClick={() => void navigate({ to: "/auth/create" })}
						/>
						<UiPrimaryButton type="submit" className="flex-1" disabled={!canSubmit}>
							{createVaultMutation.isPending ? "Creating…" : "Continue"}
						</UiPrimaryButton>
					</div>
				</OnboardingFooter>
			</form>
		</OnboardingStep>
	);
}
