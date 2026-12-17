import browser from "webextension-polyfill";

const PQ_RISK_ACCEPTED_KEY = "liquid:pq-risk-accepted";

export async function isPqRiskAccepted(): Promise<boolean> {
	const result = await browser.storage.local.get(PQ_RISK_ACCEPTED_KEY);

	return result[PQ_RISK_ACCEPTED_KEY] === true;
}

export async function acceptPqRisk(): Promise<void> {
	await browser.storage.local.set({ [PQ_RISK_ACCEPTED_KEY]: true });
}
