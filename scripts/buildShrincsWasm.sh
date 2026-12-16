#!/usr/bin/env bash
# Builds packages/shrincs/dist/shrincs.wasm: the shrincs-cpp signer and Jetty's C ABI, compiled with wasi-sdk.
#
# Uses WASI_SDK_PATH when set. Otherwise downloads the pinned wasi-sdk once into ~/.cache/jetty and checks its sha256.

set -euo pipefail

WASI_SDK_VERSION="35.0"
WASI_SDK_TAG="wasi-sdk-35"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE_DIR="${ROOT_DIR}/shrincs-cpp"
PACKAGE_DIR="${ROOT_DIR}/packages/shrincs"
OUT="${PACKAGE_DIR}/dist/shrincs.wasm"

if [ ! -f "${SOURCE_DIR}/include/shrincs.h" ]; then
	echo "error: ${SOURCE_DIR} is empty. Check out the submodule with:" >&2
	echo "       git submodule update --init shrincs-cpp" >&2
	exit 1
fi

if [ -z "${WASI_SDK_PATH:-}" ]; then
	case "$(uname -s)-$(uname -m)" in
		Darwin-arm64)
			ASSET="arm64-macos"
			SHA256="257b6c4cf1fa06006418c59e7c53a5ccf7d7020a8f18698ddef5550c17db3109"
			;;
		Darwin-x86_64)
			ASSET="x86_64-macos"
			SHA256="6499bc021cfe4d9130505ea54e3fa2334c994db8839051fb400eefbbe55f3b52"
			;;
		Linux-x86_64)
			ASSET="x86_64-linux"
			SHA256="92848e3c1e3ba924d88489232ab916af7e7ff143ae9dd5f0e437ee0ba4e88d72"
			;;
		Linux-aarch64)
			ASSET="arm64-linux"
			SHA256="9f80f1cf1a9fcbcd205a9ac1f0a73b3e979b1f21a91838969429a4fd6401c76d"
			;;
		*)
			echo "error: no pinned wasi-sdk for $(uname -s)-$(uname -m). Set WASI_SDK_PATH to a wasi-sdk ${WASI_SDK_VERSION}." >&2
			exit 1
			;;
	esac

	WASI_SDK_PATH="${XDG_CACHE_HOME:-${HOME}/.cache}/jetty/wasi-sdk-${WASI_SDK_VERSION}-${ASSET}"

	if [ ! -x "${WASI_SDK_PATH}/bin/clang++" ]; then
		NAME="wasi-sdk-${WASI_SDK_VERSION}-${ASSET}.tar.gz"
		DOWNLOAD_DIR="$(mktemp -d)"
		trap 'rm -rf "${DOWNLOAD_DIR:?}"' EXIT

		echo "Downloading ${NAME}"
		curl -fsSL --retry 3 -o "${DOWNLOAD_DIR}/${NAME}" \
			"https://github.com/WebAssembly/wasi-sdk/releases/download/${WASI_SDK_TAG}/${NAME}"

		if command -v sha256sum >/dev/null 2>&1; then
			ACTUAL="$(sha256sum "${DOWNLOAD_DIR}/${NAME}" | cut -d' ' -f1)"
		else
			ACTUAL="$(shasum -a 256 "${DOWNLOAD_DIR}/${NAME}" | cut -d' ' -f1)"
		fi

		if [ "${ACTUAL}" != "${SHA256}" ]; then
			echo "error: ${NAME} has sha256 ${ACTUAL}, expected ${SHA256}." >&2
			exit 1
		fi

		mkdir -p "${DOWNLOAD_DIR}/sdk"
		tar -xzf "${DOWNLOAD_DIR}/${NAME}" -C "${DOWNLOAD_DIR}/sdk" --strip-components 1
		mkdir -p "$(dirname "${WASI_SDK_PATH}")"
		rm -rf "${WASI_SDK_PATH:?}"
		mv "${DOWNLOAD_DIR}/sdk" "${WASI_SDK_PATH}"
	fi
fi

mkdir -p "$(dirname "${OUT}")"

# The generic SHA-256 only: the other btc_sha files are x86 and ARM transforms.
"${WASI_SDK_PATH}/bin/clang++" \
	--target=wasm32-wasip1 -mexec-model=reactor \
	-std=c++17 -O3 -flto -fno-exceptions -Wall -DHAVE_ENDIAN_H \
	-I"${SOURCE_DIR}/include" -I"${SOURCE_DIR}" -I"${SOURCE_DIR}/btc_sha" \
	"${SOURCE_DIR}"/src/*.cpp "${SOURCE_DIR}/btc_sha/sha256.cpp" "${PACKAGE_DIR}/wasm/signer.cpp" \
	-Wl,--gc-sections -Wl,--strip-all \
	-o "${OUT}"

echo "Built ${OUT} ($(wc -c <"${OUT}" | tr -d ' ') bytes)"
