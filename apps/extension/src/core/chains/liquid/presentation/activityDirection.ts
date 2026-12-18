import {
	ArrowDataTransferHorizontalIcon,
	ArrowDownLeft01Icon,
	ArrowUpRight01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

import type { PortfolioViewActivity } from "@/core/chains/application/PortfolioView";

export function directionLook(direction: PortfolioViewActivity["direction"]): {
	counterpartyLabel: string;
	icon: IconSvgElement;
	sign: string;
} {
	switch (direction) {
		case "sent": {
			return { counterpartyLabel: "To: ", icon: ArrowUpRight01Icon, sign: "−" };
		}

		case "received": {
			return { counterpartyLabel: "From: ", icon: ArrowDownLeft01Icon, sign: "+" };
		}

		default: {
			return { counterpartyLabel: "", icon: ArrowDataTransferHorizontalIcon, sign: "" };
		}
	}
}
