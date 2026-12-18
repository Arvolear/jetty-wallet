import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { type CoinView, useCoinView } from "@/store/coinView";

const VIEWS: { label: string; value: CoinView }[] = [
	{ label: "All", value: "all" },
	{ label: "Regular", value: "regular" },
	{ label: "PQ", value: "pq" },
];

export function CoinViewSwitch() {
	const { setView, view } = useCoinView();

	return (
		<RadioGroup
			aria-label="Coins shown"
			value={view}
			onValueChange={(next) => setView(next as CoinView)}
			className="flex items-center gap-1 text-[13px]"
		>
			{VIEWS.map(({ label, value }) => (
				<Radio.Root
					key={value}
					value={value}
					className="data-[checked]:bg-card cursor-pointer rounded-full px-2.5 py-0.5 opacity-50 transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 data-[checked]:opacity-100"
				>
					{label}
				</Radio.Root>
			))}
		</RadioGroup>
	);
}
