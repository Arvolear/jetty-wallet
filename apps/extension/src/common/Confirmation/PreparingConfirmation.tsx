import { useEffect, useState } from "react";

import { AppLoader } from "@/common/AppLoader";
import { UiSpinner } from "@/ui/UiSpinner";

const SHOW_AFTER_MS = 1000;

export function PreparingConfirmation() {
	const [shown, setShown] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => setShown(true), SHOW_AFTER_MS);

		return () => clearTimeout(timer);
	}, []);

	return shown ? (
		<AppLoader label="Preparing the request…" />
	) : (
		<div className="bg-jetty-ink fixed inset-0 flex items-center justify-center">
			<UiSpinner className="size-6" />
		</div>
	);
}
