"use client";

import { CircleCheck, Info, Loader, OctagonXFreeIcons, Triangle } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useCallback, useEffect } from "react";
import { type ExternalToast, toast, Toaster as Sonner } from "sonner";

import { emitter } from "@/core/event-bus";

type ToasterProps = React.ComponentProps<typeof Sonner>;

export type DefaultToastRenderPayload = {
	title?: ReactNode;
	message?: ReactNode;
	icon?: ReactNode;
};

type ToastPayloadWithDefaultLayout = DefaultToastRenderPayload & {
	children?: never;
	duration?: number;
};

type ToastPayloadWithCustomChildren = {
	children: ReactNode;
	title?: never;
	message?: never;
	icon?: never;
	duration?: never;
};

export type DefaultToastPayload = {
	opts?: ExternalToast;
} & (ToastPayloadWithDefaultLayout | ToastPayloadWithCustomChildren);

const DEFAULT_DURATION = 3_000;
// Just below the 58 px page header.
const TOAST_OFFSET = { top: 66 };

const isToastPayloadWithCustomChildren = (
	payload: DefaultToastPayload,
): payload is ToastPayloadWithCustomChildren & { opts?: ExternalToast } => {
	return "children" in payload;
};

export const UiToaster = ({ ...props }: ToasterProps) => {
	const showSuccessToast = useCallback((payload: DefaultToastPayload) => {
		if (isToastPayloadWithCustomChildren(payload)) {
			toast(payload.children, payload.opts);

			return;
		}

		toast.success(payload.title, {
			...payload.opts,
			description: payload.message,
			icon: payload.icon,
			duration: payload.opts?.duration ?? payload.duration ?? DEFAULT_DURATION,
		});
	}, []);
	const showWarningToast = useCallback((payload: DefaultToastPayload) => {
		if (isToastPayloadWithCustomChildren(payload)) {
			toast(payload.children, payload.opts);

			return;
		}

		toast.warning(payload.title, {
			...payload.opts,
			description: payload.message,
			icon: payload.icon,
			duration: payload.opts?.duration ?? payload.duration ?? DEFAULT_DURATION,
		});
	}, []);
	const showErrorToast = useCallback((payload: DefaultToastPayload) => {
		if (isToastPayloadWithCustomChildren(payload)) {
			toast(payload.children, payload.opts);

			return;
		}

		toast.success(payload.title, {
			...payload.opts,
			description: payload.message,
			icon: payload.icon,
			duration: payload.opts?.duration ?? payload.duration ?? DEFAULT_DURATION,
		});
	}, []);
	const showInfoToast = useCallback((payload: DefaultToastPayload) => {
		if (isToastPayloadWithCustomChildren(payload)) {
			toast(payload.children, payload.opts);

			return;
		}

		toast.info(payload.title, {
			...payload.opts,
			description: payload.message,
			icon: payload.icon,
			duration: payload.opts?.duration ?? payload.duration ?? DEFAULT_DURATION,
		});
	}, []);

	useEffect(() => {
		const unsubs = [
			emitter.on("success", (event) => showSuccessToast(event)),
			emitter.on("warning", (event) => showWarningToast(event)),
			emitter.on("error", (event) => showErrorToast(event)),
			emitter.on("info", (event) => showInfoToast(event)),
		];

		return () => {
			unsubs.forEach((unsub) => unsub());
		};
	}, [showErrorToast, showInfoToast, showSuccessToast, showWarningToast]);

	return (
		<Sonner
			theme="dark"
			className="toaster group"
			mobileOffset={TOAST_OFFSET}
			offset={TOAST_OFFSET}
			position="top-center"
			icons={{
				success: <HugeiconsIcon icon={CircleCheck} className="size-4" />,
				info: <HugeiconsIcon icon={Info} className="size-4" />,
				warning: <HugeiconsIcon icon={Triangle} className="size-4" />,
				error: <HugeiconsIcon icon={OctagonXFreeIcons} className="size-4" />,
				loading: <HugeiconsIcon icon={Loader} className="size-4 animate-spin" />,
			}}
			style={
				{
					"--normal-bg": "rgb(3 3 3 / 0.8)",
					"--normal-text": "var(--color-jetty-paper)",
					"--normal-border": "var(--color-jetty-line)",
					"--border-radius": "16px",
				} as React.CSSProperties
			}
			toastOptions={{
				classNames: {
					description: "text-muted-foreground!",
					error: "[&_[data-icon]]:text-jetty-red",
					success: "[&_[data-icon]]:text-jetty-green",
					title: "text-sm! font-medium!",
					toast: "cn-toast shadow-[0_12px_40px_rgb(0_0_0/0.6)]! backdrop-blur-[16px]",
					warning: "[&_[data-icon]]:text-amber-400",
				},
			}}
			{...props}
		/>
	);
};
