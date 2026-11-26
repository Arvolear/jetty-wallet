[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Community](https://img.shields.io/endpoint?color=neon&logo=telegram&label=Chat&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fsimplicity_community)](https://t.me/simplicity_community)

# Jetty Wallet

**The go-to Simplicity wallet for Liquid and Bitcoin.**

## Overview

Jetty Wallet is a browser extension wallet built around Simplicity contracts on Liquid. It shows what Simplicity UX can look like: clear approvals, private dapp access, and transactions that do exactly what the confirmation says.

> [!WARNING]
> This is experimental software, use at your own risk.

## Goals

Here are the core goals Jetty Wallet pursues:

- Neat, fast, and minimalistic browser extension.
- Privacy-oriented functionality limiting what dApps can see without explicit user approvals.
- Generic dApp <> wallet communication interface via [Wallet RPC ELIP](https://github.com/ElementsProject/ELIPs/pull/36).
- Building and signing of Simplicity transactions via [Tx Manifest ELIP](https://github.com/ElementsProject/ELIPs/pull/41).
- Display exactly what transactions are doing via [Simplicity Clear Signing ELIP](https://github.com/ElementsProject/ELIPs/pull/40).
- Wallet Connect infrastructure for establishing a dApp <> wallet connection.

## Contributing

We are open to any contributions that drive these goals forward! Please take a look at our [contributing guidelines](CONTRIBUTING.md) to get involved.

## License

The wallet is released under the MIT License.
