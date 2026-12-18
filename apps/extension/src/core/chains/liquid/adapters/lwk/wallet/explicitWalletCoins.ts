import type { ExternalUtxo } from "lwk_wasm";

import type { LwkWasmModule } from "../loadLwkWasm";
import { readExplicitWalletUtxos } from "./readExplicitWalletUtxos";

type LwkWollet = InstanceType<LwkWasmModule["Wollet"]>;

/** LWK selects only coins it unblinds, so explicit coins join as external UTXOs, which LWK still signs. */
export function explicitWalletCoins(
	lwk: LwkWasmModule,
	wollet: LwkWollet,
	assets: Set<string>,
): ExternalUtxo[] {
	const coins = readExplicitWalletUtxos(wollet).filter((coin) => assets.has(coin.rawAssetId));

	if (coins.length === 0) return [];

	const transactions = new Map(
		wollet.transactions().map((walletTx) => [walletTx.txid().toString(), walletTx.tx()]),
	);

	return coins.map(
		(coin) =>
			new lwk.ExternalUtxo(
				coin.vout,
				transactions.get(coin.txid)!,
				lwk.TxOutSecrets.fromExplicit(
					lwk.AssetId.fromString(coin.rawAssetId),
					BigInt(coin.amountSats),
				),
				wollet.maxWeightToSatisfy(),
				true,
			),
	);
}

export function explicitWalletBalance(wollet: LwkWollet, rawAssetId: string): bigint {
	return readExplicitWalletUtxos(wollet)
		.filter((coin) => coin.rawAssetId === rawAssetId)
		.reduce((total, coin) => total + BigInt(coin.amountSats), 0n);
}
