import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { SEGMENTED_TRACK } from "@/theme/surfaces";
import { cn } from "@/theme/utils";

import { ConfirmationSection } from "./ConfirmationParts";

export const FEE_SPEEDS = [
	{ name: "Slow", targetBlocks: 60, time: "~ 1 hour" },
	{ name: "Normal", targetBlocks: 10, time: "~ 10 min" },
	{ name: "Fast", targetBlocks: 1, time: "~ 1 min" },
];

export const DEFAULT_TARGET_BLOCKS = 1;

type SpeedFee = { feeSats: string; targetBlocks: number };

export function FeeSpeedPicker({
	value,
	fees,
	onChange,
}: {
	value: number;
	fees: SpeedFee[];
	onChange: (targetBlocks: number) => void;
}) {
	const feeAt = (targetBlocks: number) =>
		fees.find((fee) => fee.targetBlocks === targetBlocks)?.feeSats;
	const timeAt = (targetBlocks: number) => {
		const paid = BigInt(feeAt(targetBlocks) ?? 0);
		const fastest = FEE_SPEEDS.toSorted((a, b) => a.targetBlocks - b.targetBlocks).find(
			(speed) => BigInt(feeAt(speed.targetBlocks) ?? paid + 1n) <= paid,
		);

		return (fastest ?? FEE_SPEEDS.find((speed) => speed.targetBlocks === targetBlocks)!).time;
	};

	return (
		<ConfirmationSection
			title="Network fee"
			aside={<span className="tabular-nums">{feeAt(value)} sats</span>}
			plain
		>
			<RadioGroup
				aria-label="Fee speed"
				value={String(value)}
				onValueChange={(next) => onChange(Number(next))}
				className={cn(SEGMENTED_TRACK, "grid grid-cols-3")}
			>
				{FEE_SPEEDS.map((speed) => (
					<Radio.Root
						key={speed.targetBlocks}
						value={String(speed.targetBlocks)}
						className="data-[checked]:bg-card flex cursor-pointer flex-col items-center rounded-full px-3 py-2 opacity-50 transition-opacity outline-none hover:opacity-80 focus-visible:ring-3 data-[checked]:opacity-100"
					>
						<span className="text-base font-medium">{speed.name}</span>
						<span className="text-xs opacity-50">{timeAt(speed.targetBlocks)}</span>
					</Radio.Root>
				))}
			</RadioGroup>
		</ConfirmationSection>
	);
}
