import { type FormEvent, useEffect, useState } from "react";

import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import {
	UiDialog,
	UiDialogContent,
	UiDialogFooter,
	UiDialogHeader,
	UiDialogTitle,
} from "@/ui/UiDialog";
import { UiNotchedInput } from "@/ui/UiNotchedField";
import { OUTLINE_PILL, UiPrimaryButton } from "@/ui/UiPrimaryButton";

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
						<UiPrimaryButton disabled={!trimmed} type="submit">
							Save
						</UiPrimaryButton>
						<UiButton
							className={cn(OUTLINE_PILL, "w-full")}
							onClick={() => onOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</UiButton>
					</UiDialogFooter>
				</form>
			</UiDialogContent>
		</UiDialog>
	);
}
