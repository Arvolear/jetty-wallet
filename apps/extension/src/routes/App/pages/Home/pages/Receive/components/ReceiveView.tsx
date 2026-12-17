import {
	CheckmarkCircle02Icon,
	Copy01Icon,
	InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useState } from "react";
import QRCode from "react-qr-code";

import { Page } from "@/common/Page";
import { PqDappNotice } from "@/common/PqDappNotice";
import { SEGMENTED_LIST, SEGMENTED_TAB } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import { UiButton } from "@/ui/UiButton/base";
import { UiCopyButton } from "@/ui/UiCopyButton";
import { OUTLINE_LINK, SMALL_PILL } from "@/ui/UiPrimaryButton";
import { UiSpinner } from "@/ui/UiSpinner";
import { UiTabs, UiTabsContent, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";
import { UiTooltip, UiTooltipContent, UiTooltipProvider, UiTooltipTrigger } from "@/ui/UiTooltip";

const CONFIDENTIAL_TAB = "confidential" as const;
const EXPLICIT_TAB = "explicit" as const;
const PQ_TAB = "pq" as const;

/** Stands in for the PQ address under the blur, as the real one exists only after the reveal. */
const PQ_PLACEHOLDER = `tex1p${"q".repeat(58)}`;

const PANELS = {
	[CONFIDENTIAL_TAB]: {
		hint: "A private address. Only this wallet can see the amounts and assets sent here. Once a payment arrives, the next unused address takes its place.",
		label: "Confidential address",
	},
	[EXPLICIT_TAB]: {
		hint: "A public address. Anyone can see the amounts and assets sent here. This address never changes.",
		label: "Explicit address",
	},
	[PQ_TAB]: {
		hint: "Spent with a SHRINCS (BIP 363) hash-based signature. This address never changes, and spends cost more than from a regular address.",
		label: "PQ address",
	},
};

export type PqReceive =
	| { status: "locked" }
	| { status: "pending" }
	| { status: "ready"; address: string }
	| { status: "error"; message: string };

type Tab = keyof typeof PANELS;

function AddressPanel({ children, tab }: { children: ReactNode; tab: Tab }) {
	const { hint, label } = PANELS[tab];

	return (
		<div className="flex flex-col items-center gap-6">
			<div className="flex items-center gap-2">
				<span className="text-lg opacity-50">{label}</span>
				<UiTooltip>
					<UiTooltipTrigger
						aria-label={`What ${label.toLowerCase()} is for`}
						className="text-muted-foreground hover:text-foreground rounded-full transition-colors"
					>
						<HugeiconsIcon icon={InformationCircleIcon} size={16} />
					</UiTooltipTrigger>
					<UiTooltipContent>{hint}</UiTooltipContent>
				</UiTooltip>
			</div>

			{children}
		</div>
	);
}

function AddressCode({ address }: { address: string }) {
	return (
		<>
			<div className="rounded-2xl bg-white p-3">
				<QRCode value={address} size={176} bgColor="#ffffff" fgColor="#000000" />
			</div>

			<p className="w-full font-mono text-sm break-all opacity-50">{address}</p>
		</>
	);
}

function PqCode({ onReveal, pq }: { onReveal: () => void; pq: PqReceive }) {
	if (pq.status === "ready") return <AddressCode address={pq.address} />;

	if (pq.status === "error") {
		return <p className="text-jetty-red w-full text-sm break-words">{pq.message}</p>;
	}

	if (pq.status === "pending") {
		return (
			<div className="flex h-[200px] items-center">
				<UiSpinner className="size-6" />
			</div>
		);
	}

	return (
		<div className="relative flex w-full flex-col items-center gap-6">
			<div
				aria-hidden
				className="pointer-events-none flex flex-col items-center gap-6 opacity-25 blur-md select-none"
			>
				<AddressCode address={PQ_PLACEHOLDER} />
			</div>
			<div className="absolute inset-x-0 top-0 flex h-[200px] flex-col items-center justify-center gap-3 px-4">
				<p className="text-lg font-medium">Experimental</p>
				<p className="text-balance opacity-70">
					PQ addresses run on unaudited research code and are not fully quantum-safe yet, since
					taproot still allows key path spends. Send only small amounts.
				</p>
				<UiButton className={SMALL_PILL} onClick={onReveal} type="button" variant="outline">
					Continue, understanding the risk
				</UiButton>
			</div>
		</div>
	);
}

function CopyAddress({ address }: { address: string | null }) {
	if (address === null) {
		return (
			<button className={cn(OUTLINE_LINK, "w-full gap-2.5")} disabled type="button">
				<HugeiconsIcon icon={Copy01Icon} size={20} />
				Copy address
			</button>
		);
	}

	return (
		<UiCopyButton className={cn(OUTLINE_LINK, "w-full gap-2.5")} value={address}>
			{(copied) => (
				<>
					<HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} size={20} />
					{copied ? "Copied" : "Copy address"}
				</>
			)}
		</UiCopyButton>
	);
}

export function ReceiveView({
	address,
	accountName,
	chainName,
	explicit,
	onRevealPq,
	pq,
}: {
	address: string;
	accountName: string;
	chainName: string;
	explicit: string;
	/** Accepts the risk when the PQ tab is locked, and shows the address. */
	onRevealPq: () => void;
	pq: PqReceive;
}) {
	const [tab, setTab] = useState<Tab>(CONFIDENTIAL_TAB);
	const addresses = {
		[CONFIDENTIAL_TAB]: address,
		[EXPLICIT_TAB]: explicit,
		[PQ_TAB]: pq.status === "ready" ? pq.address : null,
	};

	const handleTabChange = (value: Tab) => {
		setTab(value);

		if (value === PQ_TAB && pq.status === "pending") onRevealPq();
	};

	return (
		<UiTooltipProvider>
			<Page
				back={{ label: "Back", to: "/app" }}
				footer={
					<div className="flex flex-col gap-3">
						{tab === PQ_TAB && pq.status === "ready" ? <PqDappNotice /> : null}
						<CopyAddress address={addresses[tab]} />
					</div>
				}
				title="Receive"
			>
				<div className="flex flex-col items-center gap-4 px-6 pb-6 text-center text-sm">
					<p className="flex items-center gap-2">
						<span className="text-muted-foreground">Account:</span>
						<span className="flex items-center gap-1.5">
							{accountName}
							<span aria-hidden className="bg-jetty-paper size-[3px] rounded-full" />
							{chainName}
						</span>
					</p>

					<UiTabs
						className="w-full gap-6"
						onValueChange={(value) => handleTabChange(value as Tab)}
						value={tab}
					>
						<UiTabsList className={SEGMENTED_LIST}>
							<UiTabsTrigger className={SEGMENTED_TAB} value={CONFIDENTIAL_TAB}>
								Confidential
							</UiTabsTrigger>
							<UiTabsTrigger className={SEGMENTED_TAB} value={EXPLICIT_TAB}>
								Explicit
							</UiTabsTrigger>
							<UiTabsTrigger className={SEGMENTED_TAB} value={PQ_TAB}>
								PQ
							</UiTabsTrigger>
						</UiTabsList>

						{([CONFIDENTIAL_TAB, EXPLICIT_TAB] as const).map((value) => (
							<UiTabsContent key={value} value={value}>
								<AddressPanel tab={value}>
									<AddressCode address={addresses[value]} />
								</AddressPanel>
							</UiTabsContent>
						))}
						<UiTabsContent value={PQ_TAB}>
							<AddressPanel tab={PQ_TAB}>
								<PqCode onReveal={onRevealPq} pq={pq} />
							</AddressPanel>
						</UiTabsContent>
					</UiTabs>
				</div>
			</Page>
		</UiTooltipProvider>
	);
}
