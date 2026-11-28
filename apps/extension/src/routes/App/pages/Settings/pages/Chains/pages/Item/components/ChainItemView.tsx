import type { ReactNode } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import { NETWORKS_TRAIL } from "@/routes/App/pages/Settings/components/settingsTrails";
import { cn } from "@/theme/utils";
import { UiButton } from "@/ui/UiButton/base";
import { DANGER_PILL, UiPrimaryButton } from "@/ui/UiPrimaryButton";

type ChainItemViewProps = {
	children: ReactNode;
	chainName: string;
	isRemoving?: boolean;
	isSaving: boolean;
	onRemove?: () => void;
	onSave: () => void;
};

export function ChainItemView({
	children,
	chainName,
	isRemoving,
	isSaving,
	onRemove,
	onSave,
}: ChainItemViewProps) {
	return (
		<Page title={<PageCrumbs current={chainName} trail={NETWORKS_TRAIL} />}>
			<div className="flex flex-col gap-6 px-6 pt-3 pb-6">
				{children}
				<div className="flex flex-col gap-2">
					{onRemove ? (
						<UiButton
							className={cn(DANGER_PILL, "w-full")}
							disabled={isRemoving}
							onClick={onRemove}
							type="button"
							variant="outline"
						>
							{isRemoving ? "Removing…" : "Remove network"}
						</UiButton>
					) : null}
					<UiPrimaryButton disabled={isSaving} onClick={onSave} type="button">
						{isSaving ? "Saving…" : "Save"}
					</UiPrimaryButton>
				</div>
			</div>
		</Page>
	);
}
