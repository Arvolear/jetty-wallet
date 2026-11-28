import type { ReactNode } from "react";

import { AppGlow } from "@/routes/App/components/AppGlow";
import { UiButton } from "@/ui/UiButton/base";
import { BUTTON_PAIR, OUTLINE_PILL } from "@/ui/UiPrimaryButton";

import { DappProvided } from "./ConfirmationParts";

type Props = {
	origin?: string;
	account?: string;
	network?: string;
	title: string;
	statement?: ReactNode;
	statementByDapp?: string;
	children?: ReactNode;
	footer: ReactNode;
	/** The wallet's own question, as "Reset wallet?": a centred title with no dapp panel above. */
	centered?: boolean;
};

export function ConfirmationLayout({
	origin,
	account,
	network,
	title,
	statement,
	statementByDapp,
	children,
	footer,
	centered = false,
}: Props) {
	const host = origin === undefined ? undefined : hostOf(origin);

	return (
		<div className="bg-jetty-ink text-jetty-paper relative flex size-full flex-col overflow-clip">
			<AppGlow />
			{centered ? (
				<header className="relative flex flex-col gap-2 px-6 pt-8 pb-2 text-center">
					<h1 className="text-2xl font-medium break-words">{title}</h1>
					{statement !== undefined && <p className="text-sm opacity-50">{statement}</p>}
				</header>
			) : (
				<header className="bg-jetty-ink border-jetty-line relative flex flex-col gap-3 rounded-b-3xl border-b px-6 py-4">
					{(host !== undefined || account !== undefined || network !== undefined) && (
						<div className="flex items-center gap-1">
							{host !== undefined && (
								<>
									<span
										aria-hidden="true"
										className="bg-card border-jetty-line flex size-7 shrink-0 items-center justify-center rounded-lg border text-sm font-medium uppercase"
									>
										{host.charAt(0)}
									</span>
									<span className="min-w-0 flex-1 truncate text-[13px] opacity-50">{host}</span>
								</>
							)}
							{host === undefined && account !== undefined && (
								<span className="min-w-0 flex-1 truncate text-[13px] opacity-50">{account}</span>
							)}
							{network !== undefined && (
								<span className="bg-jetty-paper/10 ml-auto shrink-0 rounded-full px-2 pt-1 pb-[5px] text-xs font-medium">
									{network}
								</span>
							)}
						</div>
					)}
					<div className="flex flex-col gap-2">
						<h1 className="text-xl font-medium break-words">{title}</h1>
						{(statement !== undefined || statementByDapp !== undefined) && (
							<div className="flex flex-col gap-1">
								{statement !== undefined && <p className="text-xs opacity-50">{statement}</p>}
								{statementByDapp !== undefined && <DappProvided>{statementByDapp}</DappProvided>}
							</div>
						)}
					</div>
				</header>
			)}
			<main className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
				{children}
			</main>
			<footer className="bg-jetty-ink border-jetty-line relative flex flex-col gap-4 rounded-t-3xl border-t px-6 py-4">
				{footer}
			</footer>
		</div>
	);
}

export function ConfirmationActions({
	signer,
	rejectLabel = "Reject",
	confirmLabel,
	onReject,
	onConfirm,
	canConfirm = true,
	busy = false,
}: {
	signer?: string;
	rejectLabel?: string;
	confirmLabel: string;
	onReject: () => void;
	onConfirm: () => void;
	canConfirm?: boolean;
	busy?: boolean;
}) {
	return (
		<>
			{signer !== undefined && <span className="text-center text-[13px] opacity-50">{signer}</span>}
			<div className={BUTTON_PAIR}>
				<UiButton
					type="button"
					variant="outline"
					className={OUTLINE_PILL}
					disabled={busy}
					onClick={onReject}
				>
					{rejectLabel}
				</UiButton>
				<UiButton
					type="button"
					className="h-[54px] text-lg"
					disabled={busy || !canConfirm}
					onClick={onConfirm}
				>
					{confirmLabel}
				</UiButton>
			</div>
		</>
	);
}

export function signLabel(broadcast: boolean, busy: boolean): string {
	if (busy) return broadcast ? "Sending…" : "Signing…";

	return broadcast ? "Sign and send" : "Sign";
}

export function hostOf(origin: string): string {
	try {
		return new URL(origin).host || origin;
	} catch {
		return origin;
	}
}
