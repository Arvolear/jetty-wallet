import { Add01Icon, ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import {
	ADD_ACTION,
	FORM_HEADING,
	FORM_NOTE,
	FORM_SECTION,
	FORM_SECTIONS,
	TEXT_TAB,
	TEXT_TABS_LIST,
} from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiCollapsible, UiCollapsibleContent, UiCollapsibleTrigger } from "@/ui/UiCollapsible";
import { UiInput } from "@/ui/UiInput/base";
import { UiNotchedInput } from "@/ui/UiNotchedField";
import { UiSwitch } from "@/ui/UiSwitch";
import { UiTabs, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";

import {
	LIQUID_CHAIN_BACKENDS,
	LIQUID_NETWORK_KINDS,
	type LiquidChainBackend,
	type LiquidChainRecord,
	type LiquidChainSettings as LiquidChainSettingsModel,
	type LiquidHttpHeader,
} from "./LiquidChainRecord";

function parseIntInRange(value: string, min: number, max: number): number | undefined {
	const trimmed = value.trim();

	if (trimmed === "") return undefined;

	const parsed = Number(trimmed);

	if (!Number.isFinite(parsed)) return undefined;

	return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export type LiquidChainSettingsProps = {
	chain: LiquidChainRecord;
	/** Fields that open the first section, as the new network's name. */
	lead?: ReactNode;
	onChange: (chain: LiquidChainRecord) => void;
};

export function LiquidChainSettings({ chain, lead, onChange }: LiquidChainSettingsProps) {
	const settings = chain.settings;
	const backend = settings.backend;
	const headers = backend.headers ?? [];
	const isCustom = settings.network === LIQUID_NETWORK_KINDS.REGTEST;

	const patchSettings = (patch: Partial<LiquidChainSettingsModel>) => {
		onChange({ ...chain, settings: { ...settings, ...patch } });
	};

	const patchBackend = (patch: Partial<LiquidChainBackend>) => {
		patchSettings({ backend: { ...backend, ...patch } });
	};

	const setHeaders = (next: LiquidHttpHeader[]) => {
		patchBackend({ headers: next.length > 0 ? next : undefined });
	};

	const patchHeader = (index: number, patch: Partial<LiquidHttpHeader>) => {
		setHeaders(
			headers.map((current, position) => (position === index ? { ...current, ...patch } : current)),
		);
	};

	const backendKind = backend.waterfalls
		? LIQUID_CHAIN_BACKENDS.WATERFALLS
		: LIQUID_CHAIN_BACKENDS.ESPLORA;

	return (
		<div className={FORM_SECTIONS}>
			{lead || isCustom ? (
				<section className={FORM_SECTION}>
					{lead}
					{isCustom && (
						<>
							<UiNotchedInput
								id="liquid-policy-asset"
								label="Policy asset (L-BTC)"
								value={settings.policyAsset ?? ""}
								onChange={(event) =>
									patchSettings({ policyAsset: event.target.value || undefined })
								}
							/>
							<p className={FORM_NOTE}>
								The L-BTC asset ID on this network. Leave empty to use the default regtest asset.
							</p>
						</>
					)}
				</section>
			) : null}

			<section className={FORM_SECTION}>
				<h2 className={FORM_HEADING}>Backend</h2>
				<div className="flex flex-col gap-3">
					<UiTabs
						className="px-6"
						value={backendKind}
						onValueChange={(value) =>
							patchBackend({ waterfalls: value === LIQUID_CHAIN_BACKENDS.WATERFALLS })
						}
					>
						<UiTabsList className={TEXT_TABS_LIST} variant="line">
							<UiTabsTrigger className={TEXT_TAB} value={LIQUID_CHAIN_BACKENDS.ESPLORA}>
								Esplora
							</UiTabsTrigger>
							<UiTabsTrigger className={TEXT_TAB} value={LIQUID_CHAIN_BACKENDS.WATERFALLS}>
								Waterfalls
							</UiTabsTrigger>
						</UiTabsList>
					</UiTabs>
					<UiInput
						aria-label="Backend URL"
						placeholder="https://blockstream.info/liquid/api"
						value={backend.url}
						onChange={(event) => patchBackend({ url: event.target.value })}
					/>
				</div>
			</section>

			<section className={FORM_SECTION}>
				<div className={cn(FORM_HEADING, "pr-4")}>
					<h2>Headers</h2>
					<button
						className={ADD_ACTION}
						onClick={() => setHeaders([...headers, { name: "", value: "" }])}
						type="button"
					>
						<HugeiconsIcon icon={Add01Icon} size={14} />
						Add
					</button>
				</div>
				{headers.map((header, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- headers have no identity of their own
					<div key={index} className="flex items-center gap-2">
						<UiInput
							aria-label="Header name"
							placeholder="Header"
							value={header.name}
							onChange={(event) => patchHeader(index, { name: event.target.value })}
						/>
						<UiInput
							aria-label="Header value"
							placeholder="Value"
							value={header.value}
							onChange={(event) => patchHeader(index, { value: event.target.value })}
						/>
						<button
							aria-label="Remove header"
							className="flex size-8 shrink-0 items-center justify-center rounded-full opacity-50 transition-opacity hover:opacity-100"
							onClick={() => setHeaders(headers.filter((_, position) => position !== index))}
							type="button"
						>
							<HugeiconsIcon icon={Cancel01Icon} size={16} />
						</button>
					</div>
				))}
				<p className={FORM_NOTE}>
					Sent with every request, for servers that require an API key (such as Authorization or
					x-api-key).
				</p>
			</section>

			<UiCollapsible className={FORM_SECTION} defaultOpen={false}>
				<UiCollapsibleTrigger className="group flex w-fit cursor-pointer items-center gap-2.5 px-6 text-sm">
					Advanced settings
					<HugeiconsIcon
						icon={ArrowDown01Icon}
						className="size-5 transition-transform group-data-[panel-open]:rotate-180"
					/>
				</UiCollapsibleTrigger>
				<UiCollapsibleContent className="flex flex-col gap-4">
					<div className="flex items-center gap-3 px-6 py-1">
						<label className="flex-1 text-base opacity-90" htmlFor="liquid-utxo-only">
							UTXO only
						</label>
						<UiSwitch
							checked={backend.utxoOnly === true}
							id="liquid-utxo-only"
							onCheckedChange={(checked) => patchBackend({ utxoOnly: checked ? true : undefined })}
						/>
					</div>
					<UiNotchedInput
						id="liquid-timeout"
						label="Timeout"
						max={255}
						min={0}
						suffix="sec"
						type="number"
						value={backend.timeout ?? ""}
						onChange={(event) =>
							patchBackend({ timeout: parseIntInRange(event.target.value, 0, 255) })
						}
					/>
					<UiNotchedInput
						id="liquid-concurrency"
						label="Concurrency"
						min={1}
						type="number"
						value={backend.concurrency ?? ""}
						onChange={(event) =>
							patchBackend({ concurrency: parseIntInRange(event.target.value, 1, 1000) })
						}
					/>
				</UiCollapsibleContent>
			</UiCollapsible>

			<section className={FORM_SECTION}>
				<label className={FORM_HEADING} htmlFor="liquid-explorer-url">
					Explorer URL
				</label>
				<UiInput
					id="liquid-explorer-url"
					placeholder="https://blockstream.info/liquid/"
					value={settings.explorerUrl ?? ""}
					onChange={(event) => patchSettings({ explorerUrl: event.target.value || undefined })}
				/>
				<p className={FORM_NOTE}>Where the &ldquo;View on explorer&rdquo; links lead.</p>
			</section>
		</div>
	);
}
