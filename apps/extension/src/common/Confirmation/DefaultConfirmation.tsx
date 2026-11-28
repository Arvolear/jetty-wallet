import { useState } from "react";

import type { ConfirmationRequest } from "@/helpers/background";
import { GLASS_CARD } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiInput } from "@/ui/UiInput/base";

import { ConfirmationActions, ConfirmationLayout } from "./ConfirmationLayout";

type Props = {
	busy?: boolean;
	onConfirm: (result?: unknown) => void;
	onDecline: () => void;
	request: ConfirmationRequest;
};

export function DefaultConfirmation({ busy, onConfirm, onDecline, request }: Props) {
	const [typed, setTyped] = useState("");
	const { confirmPhrase } = request;
	const local = request.requester === undefined;

	return (
		<ConfirmationLayout
			centered={local}
			origin={request.requester?.origin}
			statement={local ? request.message : undefined}
			title={request.title}
			footer={
				<ConfirmationActions
					busy={busy}
					canConfirm={confirmPhrase === undefined || typed.trim() === confirmPhrase}
					confirmLabel={request.confirmLabel ?? "Confirm"}
					rejectLabel={request.rejectLabel}
					onReject={onDecline}
					onConfirm={() => onConfirm()}
				/>
			}
		>
			{!local && request.message && (
				<p className={cn(GLASS_CARD, "px-4 py-3 text-sm break-words whitespace-pre-wrap")}>
					{request.message}
				</p>
			)}
			{confirmPhrase !== undefined && (
				<UiInput
					aria-label={`Type ${confirmPhrase} to confirm`}
					autoComplete="off"
					placeholder={`Type ${confirmPhrase} to confirm`}
					spellCheck={false}
					value={typed}
					onChange={(event) => setTyped(event.target.value)}
				/>
			)}
		</ConfirmationLayout>
	);
}
