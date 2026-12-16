#!/usr/bin/env python3
"""Generates src/vectors.json with the SHRINCS BIP reference implementation.

Usage: genVectors.py <path to shrincs.py of SHRINCS/shrincs-bip>

One key with Jetty's parameters: a balanced tree of depth 10 and an empty ctx. Every signature is checked with
`shrincs_verify` before it is written, and the seed and messages are fixed, so the output is reproducible.
"""
import importlib.util
import json
import os
import random
import sys
from multiprocessing import Pool

DEPTH = 10
STATE_COUNTERS = [0, 1, 2, 511, 512, 1022, 1023]
STATELESS_COUNT = 2

spec = importlib.util.spec_from_file_location("shrincs", sys.argv[1])
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)


def sign(job):
    sk, pk, counter, message, opt_rand = job
    signature = S.shrincs_sign(message, b"", sk, counter, opt_rand)
    assert signature is not None and S.shrincs_verify(message, signature, b"", pk), counter

    return {
        "stateCounter": counter,
        "message": message.hex(),
        "optRand": opt_rand.hex() if opt_rand else None,
        "signature": signature.hex(),
    }


def main():
    rng = random.Random(0x4A455454)
    seed = rng.randbytes(48)
    structure = bytes([S.FXMSS_SHAPE_BALANCED, DEPTH])
    sk, pk = S.shrincs_keygen(seed, structure)
    jobs = [(sk, pk, counter, rng.randbytes(32), None) for counter in STATE_COUNTERS]
    jobs += [(sk, pk, None, rng.randbytes(32), rng.randbytes(16) if n % 2 else None) for n in range(STATELESS_COUNT)]

    with Pool() as pool:
        signatures = pool.map(sign, jobs, chunksize=1)

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "vectors.json")

    with open(out, "w") as f:
        json.dump({"structure": structure.hex(), "seed": seed.hex(), "publicKey": pk.hex(), "signatures": signatures}, f, indent="\t")
        f.write("\n")

    print(f"Wrote {len(signatures)} signature(s) to {os.path.normpath(out)}")


if __name__ == "__main__":
    main()
