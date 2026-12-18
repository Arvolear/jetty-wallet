import { create } from "zustand";
import { combine, persist } from "zustand/middleware";

export type CoinView = "all" | "pq" | "regular";

export const useCoinView = create(
	persist(
		combine({ view: "all" as CoinView }, (set) => ({
			setView: (view: CoinView) => set({ view }),
		})),
		{ name: "jetty:coin-view" },
	),
);
