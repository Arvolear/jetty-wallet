import { createContext, type ReactNode, useContext, useEffect } from "react";

export type Theme = "dark" | "light" | "system";

type ThemeProviderState = {
	theme: Theme;
	systemTheme: Exclude<Theme, "system">;
	setTheme: (theme: Theme) => void;
};

/** Only the dark appearance exists for now; light and system return once they are designed. */
const DARK: ThemeProviderState = { theme: "dark", systemTheme: "dark", setTheme: () => {} };

export const ThemeProviderContext = createContext<ThemeProviderState>(DARK);

export function ThemeProvider({ children }: { children: ReactNode }) {
	useEffect(() => {
		const root = document.documentElement;

		root.classList.remove("light");
		root.classList.add("dark");
		root.style.colorScheme = "dark";
	}, []);

	return <ThemeProviderContext value={DARK}>{children}</ThemeProviderContext>;
}

export const useTheme = () => useContext(ThemeProviderContext);
