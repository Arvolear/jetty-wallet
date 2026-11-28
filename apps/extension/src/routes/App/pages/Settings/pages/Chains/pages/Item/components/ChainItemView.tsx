import type { ReactNode } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import { NETWORKS_TRAIL } from "@/routes/App/pages/Settings/components/settingsTrails";
import { UiDangerButton, UiPrimaryButton } from "@/ui/UiPrimaryButton";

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
						<UiDangerButton disabled={isRemoving} onClick={onRemove} type="button">
							{isRemoving ? "Removing…" : "Remove network"}
						</UiDangerButton>
					) : null}
					<UiPrimaryButton disabled={isSaving} onClick={onSave} type="button">
						{isSaving ? "Saving…" : "Save"}
					</UiPrimaryButton>
				</div>
			</div>
		</Page>
	);
}
