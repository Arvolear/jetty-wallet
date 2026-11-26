import { create } from "zustand";
import { combine, persist } from "zustand/middleware";

/** Whether balances show as dots instead of numbers, remembered on this device. */
export const useHiddenAmounts = create(
	persist(
		combine({ hidden: false }, (set) => ({
			toggle: () => set((state) => ({ hidden: !state.hidden })),
		})),
		{ name: "jetty:hidden-amounts" },
	),
);

export const HIDDEN_AMOUNT = "••••";
