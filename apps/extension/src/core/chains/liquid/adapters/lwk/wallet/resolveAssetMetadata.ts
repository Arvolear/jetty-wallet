import { logger } from "@/core/logger";

import type { LwkNetwork } from "../createLwkNetwork";
import type { LwkWasmModule } from "../loadLwkWasm";
import { type AssetMetadata, verifyRegistryEntry } from "./verifyRegistryEntry";

export type { AssetMetadata } from "./verifyRegistryEntry";

const REGISTRY_TIMEOUT_MS = 10_000;

const metadataCache = new Map<string, AssetMetadata>();

export async function resolveIssuedAssetMetadata(
	lwk: LwkWasmModule,
	network: LwkNetwork,
	issuedRawAssetIds: readonly string[],
): Promise<Map<string, AssetMetadata>> {
	const registryUrl = registryUrlOf(network);
	const resolved = new Map<string, AssetMetadata>();

	await Promise.all(
		issuedRawAssetIds.map(async (rawAssetId) => {
			const metadata =
				metadataCache.get(rawAssetId) ??
				(registryUrl === undefined ? undefined : await fetchVerified(lwk, registryUrl, rawAssetId));

			if (metadata === undefined) return;

			metadataCache.set(rawAssetId, metadata);
			resolved.set(rawAssetId, metadata);
		}),
	);

	return resolved;
}

async function fetchVerified(
	lwk: LwkWasmModule,
	registryUrl: string,
	rawAssetId: string,
): Promise<AssetMetadata | undefined> {
	try {
		const response = await fetch(`${registryUrl}/${rawAssetId}`, {
			signal: AbortSignal.timeout(REGISTRY_TIMEOUT_MS),
		});

		if (!response.ok) return undefined;

		const metadata = verifyRegistryEntry(lwk, rawAssetId, await response.json());

		if (metadata === undefined) {
			logger.warn("[liquid-sync] registry entry does not commit to its asset", { rawAssetId });
		}

		return metadata;
	} catch (error) {
		logger.warn("[liquid-sync] asset registry lookup failed", { error, rawAssetId });

		return undefined;
	}
}

function registryUrlOf(network: LwkNetwork): string | undefined {
	if (network.isMainnet()) return "https://assets.blockstream.info";
	if (network.isTestnet()) return "https://assets-testnet.blockstream.info";

	return undefined;
}
