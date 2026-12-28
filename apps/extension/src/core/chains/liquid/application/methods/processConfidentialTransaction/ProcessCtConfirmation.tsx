import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { IntentPart, ShownConfirmation, ShownFlowRow } from "@jetty/tx-manifest";
import { useState } from "react";

import type { ConfirmationRenderer } from "@/common/Confirmation";
import {
	AssetsGroup,
	ConfirmationDetails,
	count,
	DetailsGroup,
	DetailsRow,
} from "@/common/Confirmation/ConfirmationDetails";
import {
	ConfirmationActions,
	ConfirmationLayout,
	signLabels,
} from "@/common/Confirmation/ConfirmationLayout";
import {
	AmountRow,
	ConfirmationNote,
	ConfirmationSection,
} from "@/common/Confirmation/ConfirmationParts";
import { DEFAULT_TARGET_BLOCKS, FeeSpeedPicker } from "@/common/Confirmation/FeeSpeedPicker";
import { type KnownAssets, ShownAsset } from "@/common/Confirmation/ShownAsset";
import { PqBadge } from "@/common/PqBadge";
import type { LiquidPqSigning } from "@/core/chains/liquid/domain/LiquidRpc";
import { issuanceNote } from "@/core/chains/liquid/presentation/issuanceNote";
import { SEGMENTED_TRACK } from "@/theme/surfaces";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { OUTLINE_PILL } from "@/ui/UiPrimaryButton";

export const PROCESS_CT_CONFIRMATION_KIND = "liquid.processConfidentialTransaction";

export type ProcessCtSpeed = {
	pqSigning?: (LiquidPqSigning | null)[];
	shown: ShownConfirmation;
	targetBlocks: number;
};

/** Each side is the action paid from those coins, present only when that side builds it. */
export type ProcessCtConfirmationData = {
	assets: KnownAssets;
	broadcast: boolean;
	kind: typeof PROCESS_CT_CONFIRMATION_KIND;
	network: string;
	pq?: ProcessCtSpeed[];
	pqUnread?: true;
	regular?: ProcessCtSpeed[];
};

type Side = "descriptor" | "pq";

const ROW_KINDS = new Set(["address", "change", "data", "program", "taproot", "wallet"]);

const ORIGINS = new Set(["computed", "dapp", "verified"]);

const UNSIGNED = /^\d+$/;
const SIGNED = /^-?\d+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function provenanced(value: unknown, carries: (held: unknown) => boolean): boolean {
	return isRecord(value) && ORIGINS.has(value.origin as string) && carries(value.value);
}

const provenancedString = (value: unknown): boolean =>
	provenanced(value, (held) => typeof held === "string");
const provenancedBoolean = (value: unknown): boolean =>
	provenanced(value, (held) => typeof held === "boolean");
const provenancedAmount = (value: unknown, pattern: RegExp): boolean =>
	provenanced(value, (held) => typeof held === "string" && pattern.test(held));

function everyRow(value: unknown, row: (entry: unknown) => boolean): boolean {
	return Array.isArray(value) && value.every((entry) => row(entry));
}

export function isProcessCtConfirmationData(value: unknown): value is ProcessCtConfirmationData {
	if (!isRecord(value) || value.kind !== PROCESS_CT_CONFIRMATION_KIND) {
		return false;
	}

	if (
		typeof value.broadcast !== "boolean" ||
		typeof value.network !== "string" ||
		!isRecord(value.assets) ||
		!Object.values(value.assets).every(
			(known) =>
				isRecord(known) &&
				typeof known.ticker === "string" &&
				typeof known.decimals === "number" &&
				(known.issuerDomain === undefined ||
					known.issuerDomain === null ||
					typeof known.issuerDomain === "string"),
		)
	) {
		return false;
	}

	return (
		(value.pqUnread === undefined || value.pqUnread === true) &&
		(value.regular !== undefined || value.pq !== undefined) &&
		(value.regular === undefined || isSide(value.regular)) &&
		(value.pq === undefined || isSide(value.pq))
	);
}

function isSide(speeds: unknown): speeds is ProcessCtSpeed[] {
	return (
		Array.isArray(speeds) &&
		speeds.length > 0 &&
		speeds.every(
			(speed) =>
				isRecord(speed) &&
				typeof speed.targetBlocks === "number" &&
				isShown(speed.shown) &&
				(speed.pqSigning === undefined || isPqSigning(speed.pqSigning, speed.shown)),
		)
	);
}

function isPqSigning(signing: unknown, shown: unknown): boolean {
	return (
		Array.isArray(signing) &&
		isRecord(shown) &&
		Array.isArray(shown.inputs) &&
		signing.length === shown.inputs.length &&
		signing.every((each) => each === null || each === "stateful" || each === "stateless")
	);
}

function isShown(shown: unknown): boolean {
	return (
		isRecord(shown) &&
		provenancedString(shown.account) &&
		provenancedString(shown.action) &&
		provenancedString(shown.protocol) &&
		provenancedString(shown.feeAsset) &&
		provenancedAmount(shown.feeSats, UNSIGNED) &&
		everyRow(
			shown.netEffect,
			(row) => isRecord(row) && provenancedString(row.asset) && provenancedAmount(row.sats, SIGNED),
		) &&
		everyRow(shown.inputs, isFlowRow) &&
		everyRow(
			shown.issuances,
			(row) =>
				isRecord(row) &&
				typeof row.index === "number" &&
				(row.kind === "new" || row.kind === "reissue") &&
				provenancedString(row.asset) &&
				provenancedString(row.token) &&
				provenancedAmount(row.sats, UNSIGNED) &&
				provenancedAmount(row.tokenSats, UNSIGNED),
		) &&
		everyRow(shown.outputs, isFlowRow) &&
		everyRow(
			shown.programs,
			(row) =>
				isRecord(row) &&
				provenancedString(row.address) &&
				provenancedString(row.cmr) &&
				provenancedString(row.tapleafHash) &&
				provenancedString(row.utxoType) &&
				provenancedBoolean(row.verified),
		) &&
		everyRow(
			shown.blindedAmounts,
			(row) => isRecord(row) && provenancedString(row.id) && provenancedString(row.decidedBy),
		) &&
		everyRow(
			shown.publishedAmounts,
			(row) => isRecord(row) && provenancedString(row.id) && provenancedString(row.reason),
		) &&
		(shown.summary === undefined || provenanced(shown.summary, isIntent))
	);
}

function isIntent(parts: unknown): boolean {
	return everyRow(
		parts,
		(part) =>
			isRecord(part) &&
			(typeof part.text === "string" ||
				(typeof part.asset === "string" &&
					/^[0-9a-f]{64}$/.test(part.asset) &&
					(part.sats === undefined ||
						(typeof part.sats === "string" && UNSIGNED.test(part.sats))))),
	);
}

function isFlowRow(row: unknown): boolean {
	return (
		isRecord(row) &&
		ROW_KINDS.has(row.kind as string) &&
		provenancedString(row.asset) &&
		provenancedAmount(row.sats, UNSIGNED) &&
		(row.label === undefined || provenancedString(row.label)) &&
		(row.name === undefined || provenancedString(row.name)) &&
		(row.address === undefined || provenancedString(row.address)) &&
		(row.outputKey === undefined || provenancedString(row.outputKey)) &&
		(row.dataBytes === undefined || typeof row.dataBytes === "number")
	);
}

export function ProcessCtConfirmation({
	busy = false,
	data,
	origin,
	onConfirm,
	onReject,
}: {
	busy?: boolean;
	data: ProcessCtConfirmationData;
	origin?: string;
	onConfirm: (choice: { from: Side; targetBlocks: number }) => void;
	onReject: () => void;
}) {
	const [from, setFrom] = useState<Side>(data.regular ? "descriptor" : "pq");
	const [targetBlocks, setTargetBlocks] = useState(DEFAULT_TARGET_BLOCKS);
	const speeds = (from === "pq" ? data.pq : data.regular)!;
	const speed = speeds.find((atSpeed) => atSpeed.targetBlocks === targetBlocks) ?? speeds.at(-1)!;
	const { shown: titled } = speed;
	const assetOf = (id: string) => ShownAsset.of(id, data.assets);

	return (
		<ConfirmationLayout
			origin={origin}
			network={data.network}
			title={readable(titled.action.value)}
			statement={titled.summary && intentText(titled.summary.value, assetOf)}
			statementByDapp={titled.summary === undefined ? undefined : "Described by the dapp"}
			footer={
				<ConfirmationActions
					signer={`Signing with ${titled.account.value}`}
					{...signLabels(data.broadcast)}
					busy={busy}
					onReject={onReject}
					onConfirm={() => onConfirm({ from, targetBlocks })}
				/>
			}
		>
			{data.regular && data.pq ? (
				<SideSwitch
					value={from}
					feeOf={(paying) => {
						const paid = (paying === "pq" ? data.pq : data.regular)!;
						const atSpeed =
							paid.find((candidate) => candidate.targetBlocks === targetBlocks) ?? paid.at(-1)!;

						return `${atSpeed.shown.feeSats.value} sats`;
					}}
					onChange={setFrom}
				/>
			) : null}
			{data.pqUnread ? (
				<ConfirmationNote tone="warning">
					The PQ address could not be read. Only regular coins are offered.
				</ConfirmationNote>
			) : null}
			{data.regular ? null : (
				<ConfirmationNote tone="info">
					Regular coins can't cover this action, so it's paid from the PQ address.
				</ConfirmationNote>
			)}
			<SideReview
				broadcast={data.broadcast}
				pq={from === "pq"}
				speed={speed}
				speeds={speeds}
				assetOf={assetOf}
				onSpeedChange={setTargetBlocks}
			/>
		</ConfirmationLayout>
	);
}

const SIDES: { label: string; value: Side }[] = [
	{ label: "Regular", value: "descriptor" },
	{ label: "PQ", value: "pq" },
];

function SideSwitch({
	value,
	feeOf,
	onChange,
}: {
	value: Side;
	feeOf: (side: Side) => string;
	onChange: (side: Side) => void;
}) {
	return (
		<ConfirmationSection title="Pay from" plain>
			<RadioGroup
				aria-label="Pay from"
				value={value}
				onValueChange={(next) => onChange(next as Side)}
				className={cn(SEGMENTED_TRACK, "grid grid-cols-2")}
			>
				{SIDES.map((side) => (
					<Radio.Root
						key={side.value}
						value={side.value}
						className="data-[checked]:bg-card flex cursor-pointer flex-col items-center rounded-full px-3 py-2 opacity-50 transition-opacity outline-none hover:opacity-80 focus-visible:ring-3 data-[checked]:opacity-100"
					>
						<span className="text-base font-medium">{side.label}</span>
						<span className="text-xs opacity-50">{feeOf(side.value)}</span>
					</Radio.Root>
				))}
			</RadioGroup>
		</ConfirmationSection>
	);
}

function SideReview({
	broadcast,
	pq,
	speed,
	speeds,
	assetOf,
	onSpeedChange,
}: {
	broadcast: boolean;
	pq: boolean;
	speed: ProcessCtSpeed;
	speeds: ProcessCtSpeed[];
	assetOf: (id: string) => ShownAsset;
	onSpeedChange: (targetBlocks: number) => void;
}) {
	const { shown } = speed;
	const amountOf = ({ value }: { value: string }, asset: { value: string }) =>
		assetOf(asset.value).amountWithLabel(BigInt(value));

	return (
		<>
			<ConfirmationSection
				title="Balance changes"
				aside={
					pq ? (
						// The badge stays inside the header's line height, so the switch moves nothing.
						<span className="-my-1 flex">
							<PqBadge />
						</span>
					) : undefined
				}
			>
				{shown.netEffect.map((effect) => (
					<AmountRow
						key={effect.asset.value}
						asset={assetOf(effect.asset.value)}
						units={BigInt(effect.sats.value)}
					/>
				))}
			</ConfirmationSection>
			<FeeSpeedPicker
				value={speed.targetBlocks}
				fees={speeds.map((atSpeed) => ({
					feeSats: atSpeed.shown.feeSats.value,
					targetBlocks: atSpeed.targetBlocks,
				}))}
				onChange={onSpeedChange}
			/>
			{shown.issuances.map((issuance) => (
				<ConfirmationNote key={issuance.asset.value} tone="warning">
					{issuanceNote(issuance.index + 1, {
						minted: amountOf(issuance.sats, issuance.asset),
						reissues: issuance.kind === "reissue",
						tokens:
							issuance.tokenSats.value === "0"
								? undefined
								: amountOf(issuance.tokenSats, issuance.token),
					})}
				</ConfirmationNote>
			))}
			{shown.publishedAmounts[0] !== undefined && (
				<ConfirmationNote>{sentence(shown.publishedAmounts[0].reason.value)}</ConfirmationNote>
			)}
			{!broadcast && (
				<ConfirmationNote>
					The wallet signs the transaction and hands the result back to the dapp to send.
				</ConfirmationNote>
			)}
			<ConfirmationDetails
				summary={`${count(shown.inputs.length, "input")} · ${count(shown.outputs.length, "output")}`}
			>
				<DetailsGroup title="Inputs">
					{shown.inputs.map((row, at) => (
						<FlowDetailsRow
							// oxlint-disable-next-line react/no-array-index-key
							key={at}
							index={at + 1}
							pq={pq}
							row={row}
							assetOf={assetOf}
							signing={speed.pqSigning?.[at] ?? undefined}
						/>
					))}
				</DetailsGroup>
				<DetailsGroup title="Outputs">
					{shown.outputs.map((row, at) => (
						// oxlint-disable-next-line react/no-array-index-key
						<FlowDetailsRow key={at} index={at + 1} pq={pq} row={row} assetOf={assetOf} />
					))}
				</DetailsGroup>
				{shown.programs.length > 0 && (
					<DetailsGroup title="Contracts">
						{shown.programs.map((program) => (
							<DetailsRow
								key={program.address.value}
								label={readable(program.utxoType.value)}
								note={program.cmr.value}
								value={program.verified.value ? "On-chain" : "New"}
							/>
						))}
					</DetailsGroup>
				)}
				<AssetsGroup assets={assetIdsOf(shown).map(assetOf)} />
			</ConfirmationDetails>
		</>
	);
}

function FlowDetailsRow({
	index,
	pq,
	row,
	assetOf,
	signing,
}: {
	index: number;
	pq: boolean;
	row: ShownFlowRow;
	assetOf: (id: string) => ShownAsset;
	signing?: LiquidPqSigning;
}) {
	const amount = assetOf(row.asset.value).amountWithLabel(BigInt(row.sats.value));
	const labelled =
		row.label === undefined ? {} : { note: `dapp: ${row.label.value}`, noteByDapp: true };

	switch (row.kind) {
		case "wallet": {
			return (
				<DetailsRow
					badge={pq ? <PqBadge /> : undefined}
					{...(signing && { detail: `${signing} signature` })}
					index={index}
					label="This account"
					value={amount}
					{...labelled}
				/>
			);
		}

		case "change": {
			return (
				<DetailsRow
					badge={pq ? <PqBadge /> : undefined}
					index={index}
					label="This account, change"
					value={amount}
					{...labelled}
				/>
			);
		}

		case "taproot": {
			return (
				<DetailsRow
					address={row.outputKey?.value}
					addressByDapp
					index={index}
					label="Taproot output"
					value={amount}
					{...labelled}
				/>
			);
		}

		case "data": {
			return (
				<DetailsRow
					index={index}
					label={row.label?.value ?? readable(row.name?.value ?? "Data")}
					note="Provided by the dapp"
					noteByDapp
					value={`${row.dataBytes ?? 0} bytes`}
				/>
			);
		}

		case "address": {
			const named = row.label?.value ?? (row.name && readable(row.name.value));

			return (
				<DetailsRow
					address={row.address?.value}
					addressByDapp={row.address?.origin === "dapp"}
					index={index}
					label="Not this account"
					note={named === undefined ? undefined : `dapp: ${named}`}
					noteByDapp
					value={amount}
				/>
			);
		}

		default: {
			return (
				<DetailsRow
					address={row.address?.value}
					addressByDapp={row.address?.origin === "dapp"}
					index={index}
					label={readable(row.name?.value ?? "")}
					value={amount}
					{...labelled}
				/>
			);
		}
	}
}

/** The summary can name an asset that the transaction does not move. */
function assetIdsOf(shown: ShownConfirmation): string[] {
	return [
		...[...shown.netEffect, ...shown.inputs, ...shown.outputs].map((row) => row.asset.value),
		...shown.issuances.flatMap(({ asset, token, tokenSats }) =>
			tokenSats.value === "0" ? [asset.value] : [asset.value, token.value],
		),
		...(shown.summary?.value ?? []).flatMap((part) => ("asset" in part ? [part.asset] : [])),
	];
}

function intentText(parts: IntentPart[], assetOf: (id: string) => ShownAsset): string {
	return parts
		.map((part) => {
			if ("text" in part) return part.text;

			const asset = assetOf(part.asset);

			return part.sats === undefined ? asset.label : asset.amountWithLabel(BigInt(part.sats));
		})
		.join("");
}

export function ProcessCtUnreadable({
	origin,
	network,
	onClose,
}: {
	origin?: string;
	network?: string;
	onClose: () => void;
}) {
	return (
		<ConfirmationLayout
			origin={origin}
			network={network}
			title="This request can't be shown"
			statement="The wallet could not read what the dapp asked for, so nothing was signed or sent."
			footer={
				<UiButton type="button" variant="outline" className={OUTLINE_PILL} onClick={onClose}>
					Close
				</UiButton>
			}
		/>
	);
}

function sentence(clause: string): string {
	return `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.`;
}

const KEPT_TERM = /(op_return)/i;

export function readable(name: string): string {
	const words = name
		.replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
		.split(KEPT_TERM)
		.map((part) => (KEPT_TERM.test(part) ? part : part.replaceAll(/[_-]+/g, " ")))
		.join("")
		.trim()
		.toLowerCase();

	return KEPT_TERM.test(words.split(" ")[0] ?? "")
		? words
		: words.charAt(0).toUpperCase() + words.slice(1);
}

export const processCtConfirmationRenderer: ConfirmationRenderer = {
	kind: PROCESS_CT_CONFIRMATION_KIND,
	render: ({ busy, onConfirm, onDecline, request }) => {
		const data: unknown = request.data;

		if (!isRecord(data) || data.kind !== PROCESS_CT_CONFIRMATION_KIND) {
			return null;
		}

		return isProcessCtConfirmationData(data) ? (
			<ProcessCtConfirmation
				busy={busy}
				data={data}
				origin={request.requester?.origin}
				onConfirm={onConfirm}
				onReject={onDecline}
			/>
		) : (
			<ProcessCtUnreadable
				origin={request.requester?.origin}
				network={typeof data.network === "string" ? data.network : undefined}
				onClose={onDecline}
			/>
		);
	},
};
