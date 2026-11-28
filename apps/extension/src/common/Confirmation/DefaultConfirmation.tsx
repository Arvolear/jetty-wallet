import { useState } from "react";

import type { ConfirmationRequest } from "@/helpers/background";
import { UiNotchedInput } from "@/ui/UiNotchedField";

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

	return (
		<ConfirmationLayout
			origin={request.requester?.origin}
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
			{request.message && (
				<p className="glass bg-jetty-ink/60 rounded-2xl px-4 py-3 text-sm break-words whitespace-pre-wrap">
					{request.message}
				</p>
			)}
			{confirmPhrase !== undefined && (
				<div className="pt-2">
					<UiNotchedInput
						autoComplete="off"
						id="confirm-phrase"
						label={`Type ${confirmPhrase} to confirm`}
						spellCheck={false}
						value={typed}
						onChange={(event) => setTyped(event.target.value)}
					/>
				</div>
			)}
		</ConfirmationLayout>
	);
}
