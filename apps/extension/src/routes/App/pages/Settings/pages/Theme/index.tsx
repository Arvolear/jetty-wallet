import { useTheme } from "@/contexts/ThemeProvider";

import { ThemeView } from "./components/ThemeView";

export function SettingsThemePage() {
	const { setTheme, theme } = useTheme();

	return <ThemeView onThemeChange={setTheme} theme={theme} />;
}
