import { useState } from "react";

import { Page, PageCrumbs } from "@/common/Page";
import type { ChainRecord } from "@/core/chains/application/ChainRecord";
import type { ChainGroupUi } from "@/routes/App/chainGroupUis";
import { NETWORKS_TRAIL } from "@/routes/App/pages/Settings/components/settingsTrails";
import { UiNotchedInput } from "@/ui/UiNotchedField";
import { UiPrimaryButton } from "@/ui/UiPrimaryButton";

type ChainAddFormProps = {
	error: string | null;
	groupUi: ChainGroupUi;
	isSubmitting: boolean;
	onSubmit: (chain: ChainRecord) => void;
};

export function ChainAddForm({ error, groupUi, isSubmitting, onSubmit }: ChainAddFormProps) {
	const [draft, setDraft] = useState<ChainRecord>(() => groupUi.createDraft(""));
	const Create = groupUi.Create;

	return (
		<Page title={<PageCrumbs current="Add network" trail={NETWORKS_TRAIL} />}>
			<div className="flex flex-col gap-6 px-6 pt-3 pb-6">
				<Create
					chain={draft}
					lead={
						<>
							<p className="flex gap-2 px-6 text-sm">
								<span className="text-muted-foreground">Protocol:</span>
								{groupUi.name}
							</p>
							<UiNotchedInput
								id="add-chain-name"
								label="Network name"
								maxLength={40}
								onChange={(event) => setDraft({ ...draft, name: event.target.value })}
								value={draft.name}
							/>
						</>
					}
					onChange={setDraft}
				/>

				{error ? <p className="text-jetty-red px-6 text-sm">{error}</p> : null}

				<UiPrimaryButton
					disabled={isSubmitting || draft.name.trim().length === 0}
					onClick={() => onSubmit(draft)}
					type="button"
				>
					{isSubmitting ? "Adding…" : "Add network"}
				</UiPrimaryButton>
			</div>
		</Page>
	);
}
