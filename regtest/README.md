# Local regtest

A Liquid regtest for trying out the wallet end to end. Requires [Simplex](https://github.com/BlockstreamResearch/smplx) CLI 0.3.1 or newer with `elementsd` and `electrs` (`simplexup` installs all three).

```bash
bun run regtest
```

- Starts Elements (RPC `127.0.0.1:18443`, user and password `jetty`) and Esplora (`127.0.0.1:3000`).
- Sends 1,000 L-BTC to the first address of the test mnemonic `abandon … about`. Restore the wallet from that mnemonic and pick the **Local regtest** chain.
- Mines a block as soon as a transaction arrives.

The mnemonic is public. Never use it outside regtest.
