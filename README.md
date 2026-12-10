![Jetty Wallet](assets/brand/jetty-banner.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Community](https://img.shields.io/endpoint?color=neon&logo=telegram&label=Chat&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fsimplicity_community)](https://t.me/simplicity_community)

# Jetty Wallet

**The go-to Simplicity wallet for Liquid (and soon Bitcoin).**

Jetty is a self-custodial, browser extension wallet for Liquid (and soon Bitcoin) that is specifically designed to make [Simplicity](https://github.com/BlockstreamResearch/simplicity) available to everyone.

> [!WARNING]
> This is experimental software. Use at your own risk.

## Designed for Simplicity

Jetty works with Simplicity through the [Tx Manifest](https://github.com/ElementsProject/ELIPs/pull/41), a JSON document that describes a dapp's protocol down to every input and output.

1. The dapp sends the manifest along with the SimplicityHL sources and the action to perform, such as "Pay" or "Repay loan".
2. Jetty compiles each program, checks it against the manifest, selects coins, builds, blinds, and renders the transaction.
3. That means no blind signing. You see the action by name, the balance changes, and every contract the transaction creates or spends.

Anything Jetty can't verify is rejected outright.

## Confidential first

Privacy is the default, both onchain and for dapps.

- Jetty uses Liquid Confidential Transactions wherever possible. Amounts and assets are blinded, and receive addresses are confidential by default.
- Dapps see only what you allow. When a dapp connects, you choose which accounts it can use and which reads require approval: addresses, balances, coins, descriptors.
- Blinding keys and blinding factors never leave the wallet. Dapps get public descriptors and commitments: enough to work with coins but never to unblind them.

## A "hello world" example

The most basic Simplicity contract, a pay-to-public-key:

```rust
fn main() {
    let sig: Signature = witness::SIGNATURE;
    jet::bip_0340_verify((param::PUB_KEY, jet::sig_all_hash()), sig);
}
```

The manifest tells the wallet how to use the contract. Here it describes the `Pay` action, which locks L-BTC to a public key:

```json
{
    "manifest_version": "0.3.1",
    "protocol": "p2pk-simplicity",
    "chain": "liquid",
    "requires": ["simplicity"],
    "simplicity_hl": { "version": "0.9.0" },
    "utxo_types": {
        "p2pk_output": {
            "script": {
                "type": "simplicity",
                "source": "./p2pk.simf",
                "source_hash": "sha256:658bf994eac2f8dcbf5486787910513a1e4a79bd56f6e3c6c2a74dac25c0e2bf"
            },
            "asset": "lbtc"
        }
    },
    "actions": {
        "Pay": {
            "params": {
                "pubkey": { "type": "pubkey" },
                "amount_sat": { "type": "u64" }
            },
            "inputs": [
                {
                    "id": "funding_input",
                    "utxo_source": "wallet",
                    "asset": "lbtc",
                    "amount_sat": { "min_amount": "params.amount_sat" }
                }
            ],
            "outputs": [
                {
                    "id": "p2pk_out",
                    "destination": {
                        "utxo_type": "p2pk_output",
                        "compile_params": { "PUB_KEY": "params.pubkey" }
                    },
                    "amount_sat": "params.amount_sat",
                    "asset": "lbtc"
                },
                { "id": "change_out", "destination": "change", "asset": "lbtc", "optional": true }
            ]
        }
    }
}
```

A dapp then asks Jetty to perform the action. Jetty replies with the transaction receipt once the request is approved:

```ts
const LIQUID_TESTNET = "bip122:a771da8e52ee6ad581ed1e9a99825e5b";

await window.jetty.request({
  method: "wallet_createSession",
  params: {
    optionalScopes: {
      [LIQUID_TESTNET]: { methods: ["processConfidentialTransaction"], notifications: [] },
    },
  },
});

const { txid } = await window.jetty.request({
  method: "wallet_invokeMethod",
  params: {
    scope: LIQUID_TESTNET,
    request: {
      method: "processConfidentialTransaction",
      params: {
        manifest,
        contractSources: { "./p2pk.simf": p2pkSource },
        action: "Pay",
        params: { pubkey, amount_sat: 1000 },
        broadcast: true,
      },
    },
  },
});
```

## Standards

Jetty is built on open standards that any dapp or wallet can implement:

- Wallet RPC ([ELIP 207](https://github.com/ElementsProject/ELIPs/blob/main/elip-0207.mediawiki)): how dapps talk to Liquid wallets over [CAIP-25](https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-25.md) sessions.
- Tx Manifest ([ELIP draft](https://github.com/ElementsProject/ELIPs/pull/41)): how dapps describe Simplicity contracts and their actions.
- Clear Signing ([ELIP 206](https://github.com/ElementsProject/ELIPs/blob/main/elip-0206.mediawiki)): how wallets show what a transaction does before signing.

## Getting started

First check that [Bun](https://bun.sh), [Rust](https://rustup.rs) with [wasm-pack](https://github.com/drager/wasm-pack), and LLVM's clang (`brew install llvm` on macOS) are installed.

Clone the repository with its submodules:

```bash
git clone --recursive https://github.com/Arvolear/jetty-wallet.git
cd jetty-wallet
```

Build the WASM packages first, as `bun install` depends on them:

```bash
bun run build:wasm:lwk
bun run build:wasm:smplx
```

Then install and build the extension:

```bash
bun install
bun run build
```

Load `apps/extension/dist` as an unpacked extension on `chrome://extensions` with developer mode on.

## Contributing

Crazy ideas, bug reports, and pull requests are warmly welcome. Please read the [contributing guidelines](CONTRIBUTING.md) before submitting one.

## License

Jetty Wallet is released under the MIT License.
