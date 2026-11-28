import {
	CheckmarkCircle02Icon,
	Copy01Icon,
	InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import QRCode from "react-qr-code";

import { Page } from "@/common/Page";
import { SEGMENTED_LIST, SEGMENTED_TAB } from "@/theme/surfaces";
import { cn } from "@/theme/utils.ts";
import { UiButtonVariants } from "@/ui/UiButton/base";
import { UiCopyButton } from "@/ui/UiCopyButton";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";
import { UiTabs, UiTabsContent, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";
import { UiTooltip, UiTooltipContent, UiTooltipProvider, UiTooltipTrigger } from "@/ui/UiTooltip";

const CONFIDENTIAL_TAB = "confidential" as const;
const EXPLICIT_TAB = "explicit" as const;

const PANELS = {
	[CONFIDENTIAL_TAB]: {
		hint: "A private address. Only this wallet can see the amounts and assets sent here. Once a payment arrives, the next unused address takes its place.",
		label: "Confidential address",
	},
	[EXPLICIT_TAB]: {
		hint: "A public address. Anyone can see the amounts and assets sent here. This address never changes.",
		label: "Explicit address",
	},
};

type Tab = keyof typeof PANELS;

function AddressPanel({ address, tab }: { address: string; tab: Tab }) {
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

			<div className="rounded-2xl bg-white p-3">
				<QRCode value={address} size={176} bgColor="#ffffff" fgColor="#000000" />
			</div>

			<p className="w-full font-mono text-sm break-all opacity-50">{address}</p>
		</div>
	);
}

function CopyAddress({ address }: { address: string }) {
	return (
		<UiCopyButton
			className={cn(UiButtonVariants({ variant: "outline" }), OUTLINE_PILL, "w-full gap-2.5")}
			value={address}
		>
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
}: {
	address: string;
	accountName: string;
	chainName: string;
	explicit: string;
}) {
	const [tab, setTab] = useState<Tab>(CONFIDENTIAL_TAB);
	const addresses = { [CONFIDENTIAL_TAB]: address, [EXPLICIT_TAB]: explicit };

	return (
		<UiTooltipProvider>
			<Page
				back={{ label: "Back", to: "/app" }}
				footer={<CopyAddress address={addresses[tab]} />}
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

					<UiTabs className="w-full" onValueChange={(value) => setTab(value as Tab)} value={tab}>
						<UiTabsList className={SEGMENTED_LIST}>
							<UiTabsTrigger className={SEGMENTED_TAB} value={CONFIDENTIAL_TAB}>
								Confidential
							</UiTabsTrigger>
							<UiTabsTrigger className={SEGMENTED_TAB} value={EXPLICIT_TAB}>
								Explicit
							</UiTabsTrigger>
						</UiTabsList>

						{([CONFIDENTIAL_TAB, EXPLICIT_TAB] as const).map((value) => (
							<UiTabsContent className="mt-6" key={value} value={value}>
								<AddressPanel address={addresses[value]} tab={value} />
							</UiTabsContent>
						))}
					</UiTabs>
				</div>
			</Page>
		</UiTooltipProvider>
	);
}
