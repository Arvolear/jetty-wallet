import { type FormEvent, useEffect, useState } from "react";

import { UiButton } from "@/ui/UiButton/base";
import {
	UiDialog,
	UiDialogContent,
	UiDialogFooter,
	UiDialogHeader,
	UiDialogTitle,
} from "@/ui/UiDialog";
import { UiNotchedInput } from "@/ui/UiNotchedField";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

export function RenameAccountDialog({
	currentName,
	onOpenChange,
	onSubmit,
	open,
}: {
	currentName: string;
	onOpenChange: (open: boolean) => void;
	onSubmit: (name: string) => void;
	open: boolean;
}) {
	const [name, setName] = useState(currentName);

	useEffect(() => {
		if (open) setName(currentName);
	}, [currentName, open]);

	const trimmed = name.trim();

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		if (!trimmed) return;

		onSubmit(trimmed);
		onOpenChange(false);
	};

	return (
		<UiDialog onOpenChange={onOpenChange} open={open}>
			<UiDialogContent>
				<form className="flex flex-col gap-6" onSubmit={handleSubmit}>
					<UiDialogHeader>
						<UiDialogTitle>Rename account</UiDialogTitle>
					</UiDialogHeader>
					<UiNotchedInput
						id="rename-account"
						label="Account name"
						maxLength={40}
						onChange={(event) => setName(event.target.value)}
						value={name}
					/>
					<UiDialogFooter>
						<UiButton
							className={OUTLINE_PILL}
							onClick={() => onOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</UiButton>
						<UiButton className="h-[54px] text-lg" disabled={!trimmed} type="submit">
							Save
						</UiButton>
					</UiDialogFooter>
				</form>
			</UiDialogContent>
		</UiDialog>
	);
}
