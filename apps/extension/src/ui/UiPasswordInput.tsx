import { ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, useState } from "react";

import eyeClosed from "./assets/eye-closed.svg";
import { NOTCHED_INPUT, UiNotchedField } from "./UiNotchedField";

/** A notched glass password pill with a toggle that shows the typed text. */
export function UiPasswordInput({
	id,
	label,
	...props
}: Omit<ComponentProps<"input">, "type"> & { id: string; label: string }) {
	const [shown, setShown] = useState(false);

	return (
		<UiNotchedField htmlFor={id} label={label}>
			<input {...props} id={id} className={NOTCHED_INPUT} type={shown ? "text" : "password"} />
			<button
				type="button"
				aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
				className="flex size-6 shrink-0 items-center justify-center rounded-full"
				onClick={() => setShown(!shown)}
			>
				{shown ? (
					<HugeiconsIcon icon={ViewIcon} size={20} className="opacity-50" />
				) : (
					<img alt="" className="size-6" src={eyeClosed} />
				)}
			</button>
		</UiNotchedField>
	);
}
