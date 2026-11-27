import { ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, type CSSProperties, useLayoutEffect, useRef, useState } from "react";

import eyeClosed from "./assets/eye-closed.svg";

/** A glass password pill whose label rises onto the rim once the field is focused or filled. */
export function UiPasswordInput({
	id,
	label,
	...props
}: Omit<ComponentProps<"input">, "type"> & { id: string; label: string }) {
	const [shown, setShown] = useState(false);
	const labelRef = useRef<HTMLLabelElement | null>(null);
	const [notchWidth, setNotchWidth] = useState(0);

	useLayoutEffect(() => {
		setNotchWidth(labelRef.current?.offsetWidth ?? 0);
	}, [label]);

	return (
		<div
			className="glass glass-notch flex h-[50px] items-center gap-2.5 rounded-full pr-5 pl-6"
			style={{ "--notch-width": `${notchWidth}px`, "--notch-x": "22px" } as CSSProperties}
		>
			<input
				{...props}
				id={id}
				className="peer placeholder:text-jetty-paper/50 aria-invalid:text-jetty-red min-w-0 flex-1 bg-transparent text-base outline-none disabled:opacity-50"
				type={shown ? "text" : "password"}
			/>
			<label
				ref={labelRef}
				htmlFor={id}
				className="text-jetty-paper/50 pointer-events-none absolute top-[-9.5px] left-[22px] px-1 text-xs opacity-0 transition-opacity peer-focus:opacity-100 peer-[:not(:placeholder-shown)]:opacity-100"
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
