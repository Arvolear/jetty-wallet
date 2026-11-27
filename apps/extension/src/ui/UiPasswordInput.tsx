import { ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, useState } from "react";

import { cn } from "@/theme/utils";

import eyeClosed from "./assets/eye-closed.svg";

/** A glass password pill whose label rises onto the rim once the field is focused or filled. */
export function UiPasswordInput({
	id,
	label,
	labelClassName = "bg-jetty-ink",
	...props
}: Omit<ComponentProps<"input">, "type"> & { id: string; label: string; labelClassName?: string }) {
	const [shown, setShown] = useState(false);

	return (
		<div className="glass flex h-[50px] items-center gap-2.5 rounded-full pr-5 pl-6">
			<input
				{...props}
				id={id}
				className="peer placeholder:text-jetty-paper/50 aria-invalid:text-jetty-red min-w-0 flex-1 bg-transparent text-base outline-none disabled:opacity-50"
				type={shown ? "text" : "password"}
			/>
			<label
				htmlFor={id}
				className={cn(
					"text-jetty-paper/50 pointer-events-none absolute top-[-9.5px] left-6 px-0.5 text-xs opacity-0 transition-opacity peer-focus:opacity-100 peer-[:not(:placeholder-shown)]:opacity-100",
					labelClassName,
				)}
			>
				{label}
			</label>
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
		</div>
	);
}
