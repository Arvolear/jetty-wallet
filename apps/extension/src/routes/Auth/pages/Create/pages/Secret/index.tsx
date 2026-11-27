import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";

import { UiTabs, UiTabsContent, UiTabsList, UiTabsTrigger } from "@/ui/UiTabs/base";

import { OnboardingStep } from "../../../../components/Onboarding";
import { useAuthCreateContext } from "../../index";
import { CreateSeedTab } from "./components/CreateSeedTab";
import { ImportSeedTab } from "./components/ImportSeedTab";

const SEED_TABS = [
	{
		Content: CreateSeedTab,
		description:
			"Keep this recovery phrase safe, offline if possible. Anyone with the phrase controls the funds.",
		flow: "Create wallet",
		label: "Create new",
		value: "create",
	},
	{
		Content: ImportSeedTab,
		description: "Enter or paste the 12-word recovery phrase. The phrase never leaves this device.",
		flow: "Import wallet",
		label: "Import",
		value: "import",
	},
] as const;

type SeedTab = (typeof SEED_TABS)[number]["value"];

export function AuthCreateSecretPage() {
	const navigate = useNavigate();
	const { mode } = useSearch({ strict: false });
	const { importedSeed, setSeedMaterial } = useAuthCreateContext();
	const [tab, setTab] = useState<SeedTab>(importedSeed || mode === "import" ? "import" : "create");
	const active = SEED_TABS.find(({ value }) => value === tab) ?? SEED_TABS[0];

	const handleComplete = (mnemonic: string) => {
		setSeedMaterial(mnemonic);
		void navigate({ to: "/auth/create/password" });
	};

	return (
		<OnboardingStep
			flow={active.flow}
			step={1}
			title="Recovery phrase"
			description={active.description}
		>
			<UiTabs value={tab} onValueChange={setTab} className="flex-1 gap-6">
				<UiTabsList className="border-jetty-line bg-jetty-ink w-full gap-1 border p-1 group-data-horizontal/tabs:h-[50px]">
					{SEED_TABS.map(({ label, value }) => (
						<UiTabsTrigger
							key={value}
							value={value}
							className="text-jetty-paper/50 hover:text-jetty-paper data-active:text-jetty-paper data-active:bg-card h-full text-base data-active:shadow-none"
						>
							{label}
						</UiTabsTrigger>
					))}
				</UiTabsList>

				{SEED_TABS.map(({ Content, value }) => (
					<UiTabsContent key={value} value={value} keepMounted className="flex flex-col">
						<Content onComplete={handleComplete} />
					</UiTabsContent>
				))}
			</UiTabs>
		</OnboardingStep>
	);
}
