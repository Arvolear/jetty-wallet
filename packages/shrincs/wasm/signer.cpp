// A C ABI over shrincs-cpp with Jetty's parameters: a balanced tree of depth 10 and an empty ctx.
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <vector>

#include "shrincs.h"

#define EXPORT(name) extern "C" __attribute__((export_name(name)))

namespace {
	constexpr size_t SEED_SIZE = 3 * Parameters::N;
	constexpr size_t MESSAGE_SIZE = 32;
	constexpr size_t OPT_RAND_SIZE = Parameters::N;
	constexpr unsigned char DEPTH = 10;
	const std::vector<unsigned char> STRUCTURE = {FXMSSShape::FXMSS_SHAPE_BALANCED, DEPTH};
	const std::vector<unsigned char> CTX;

	void wipe(std::vector<unsigned char>& bytes) {
		volatile unsigned char* data = bytes.data();

		for (size_t i = 0; i < bytes.size(); i++) {
			data[i] = 0;
		}
	}

	class Key {
		public:
			SHRINCS::SecretKey sk;
			bool valid;

			explicit Key(const uint8_t* seed) {
				std::vector<unsigned char> bytes(seed, seed + SEED_SIZE);

				valid = SHRINCS::shrincs_keygen(bytes, STRUCTURE, sk);
				wipe(bytes);
			}

			~Key() {
				wipe(sk.seed);
				wipe(sk.prf);
			}

			size_t sign(const uint8_t* message, const uint64_t* leaf, const uint8_t* opt_rand, uint8_t* out) const {
				std::vector<unsigned char> msg(message, message + MESSAGE_SIZE), rand, signature;

				if (opt_rand != nullptr) {
					rand.assign(opt_rand, opt_rand + OPT_RAND_SIZE);
				}

				if (!valid || !SHRINCS::shrincs_sign(msg, CTX, sk, leaf, rand, signature)) {
					return 0;
				}

				memcpy(out, signature.data(), signature.size());

				return signature.size();
			}
	};
}

EXPORT("shrincs_alloc") void* shrincs_alloc(size_t size) {
	return malloc(size);
}

EXPORT("shrincs_free") void shrincs_free(void* pointer) {
	free(pointer);
}

// Writes the 48-byte public key pk_seed ‖ sl_root ‖ sf_root. Returns 1, or 0 on failure.
EXPORT("shrincs_key_gen") int shrincs_key_gen(const uint8_t* seed, uint8_t* out) {
	Key key(seed);

	if (!key.valid) {
		return 0;
	}

	memcpy(out, key.sk.pk.seed.data(), Parameters::N);
	memcpy(out + Parameters::N, key.sk.pk.sl_root.data(), Parameters::N);
	memcpy(out + 2 * Parameters::N, key.sk.pk.sf_root.data(), Parameters::N);

	return 1;
}

// Signs with the given leaf. Returns the signature length, or 0 on failure, also for a leaf past the tree, which
// shrincs_sign would sign stateless.
EXPORT("shrincs_sign_stateful") size_t shrincs_sign_stateful(const uint8_t* seed, uint32_t leaf, const uint8_t* message, uint8_t* out) {
	if (leaf >= (1u << DEPTH)) {
		return 0;
	}

	uint64_t counter = leaf;

	return Key(seed).sign(message, &counter, nullptr, out);
}

// Signs stateless, deterministically when opt_rand is null. Returns the signature length, or 0 on failure.
EXPORT("shrincs_sign_stateless") size_t shrincs_sign_stateless(const uint8_t* seed, const uint8_t* message, const uint8_t* opt_rand, uint8_t* out) {
	return Key(seed).sign(message, nullptr, opt_rand, out);
}
