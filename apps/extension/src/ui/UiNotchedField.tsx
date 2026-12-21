import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { cn } from "@/theme/utils";

export const NOTCHED_INPUT =
	"placeholder:text-jetty-paper/50 aria-invalid:text-jetty-red min-w-0 flex-1 bg-transparent text-base outline-none disabled:opacity-50";

export function UiNotchedField({
	children,
	className,
	htmlFor,
	label,
	raised = false,
}: {
	children: ReactNode;
	className?: string;
	htmlFor: string;
	label: string;
	raised?: boolean;
}) {
	const labelRef = useRef<HTMLLabelElement | null>(null);
	const [notchWidth, setNotchWidth] = useState(0);

	useLayoutEffect(() => {
		setNotchWidth(labelRef.current?.offsetWidth ?? 0);
	}, [label]);

	return (
		<div
			data-raised={raised || undefined}
			className={cn(
				"group/notch glass glass-notch flex h-[50px] items-center gap-2.5 rounded-full pr-5 pl-6",
				className,
			)}
			role="presentation"
			style={{ "--notch-width": `${notchWidth}px`, "--notch-x": "22px" } as CSSProperties}
			onMouseDown={(event) => {
				// Not a <label>: the field already holds the notch label, and nested labels are invalid.
				if ((event.target as HTMLElement).closest("input, button")) return;

				event.preventDefault();
				document.getElementById(htmlFor)?.focus();
			}}
		>
			{children}
			<label
				ref={labelRef}
				htmlFor={htmlFor}
				className="text-jetty-paper/50 pointer-events-none absolute top-[-9.5px] left-[22px] px-1 text-xs opacity-0 transition-opacity group-has-[input:focus]/notch:opacity-100 group-has-[input:not(:placeholder-shown)]/notch:opacity-100 group-data-raised/notch:opacity-100"
			>
				{label}
			</label>
		</div>
	);
}

export function UiNotchedInput({
	className,
	id,
	label,
	suffix,
	...props
}: ComponentProps<"input"> & { id: string; label: string; suffix?: string }) {
	return (
		<UiNotchedField htmlFor={id} label={label}>
			<input
				placeholder={label}
				{...props}
				id={id}
				className={cn(
					NOTCHED_INPUT,
					"[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
					className,
				)}
			/>
			{suffix ? <span className="shrink-0 opacity-50">{suffix}</span> : null}
		</UiNotchedField>
	);
}
