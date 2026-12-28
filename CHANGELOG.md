# Changelog

## [0.2.2]

- Fixed some medium and low bugs.

## [0.2.1]

- Liquid scans keep one wallet state per account and fetch only the new updates - that way syncing makes far fewer backend requests.
- Liquid mainnet uses the Waterfalls backend by default.

## [0.2.0]

- Experimental post-quantum (PQ) coins on Liquid, secured by SHRINCS signatures. Each account can reveal a PQ address, send from and to the address, and pay dapp actions from PQ coins.
- Balances, activity and confirmations show which coins are regular and which are PQ.
- Simplex updated past 0.4.0.

## [0.1.2]

- Simplex updated to 0.3.1: contracts compile with SimplicityHL 0.10.0 and manifests written for 0.9.0 are still accepted.
- LWK updated to 0.21.0.
- Blinding factors can be full 32-byte values from params or deployment fields, in hex or decimal, including arithmetic such as `instance.FACTOR + 1` in blinding fields and hooks.
- Params sent as JSON numbers work in program arguments and contract state.
- The local regtest mines with Simplex's built-in auto-mining.

## [0.1.1]

- Dapp identity requests follow the Wallet RPC ELIP, with a confirmation before sharing the identity public key or a shared key.
- Transaction reviews follow the Clear Signing ELIP. Registry asset names are verified against the asset's contract before they are shown.
- Tx Manifests support `ui` labels, `on_post_broadcast` hooks and `inputs.<id>.<field>` references.
- CI actions moved off the deprecated Node 20 runtime.

## [0.1.0]

First release of Jetty Wallet.
