#include "../include/vpn_crypto.h"
#include <openssl/evp.h>
#include <openssl/kdf.h>
#include <openssl/rand.h>
#include <sodium.h>
#include <stdexcept>

namespace vpn_crypto {

std::vector<uint8_t> KeyGenerator::pbkdf2(
    const std::string& password,
    const std::vector<uint8_t>& salt,
    int iterations,
    size_t key_length
) {
    std::vector<uint8_t> derived_key(key_length);

    if (PKCS5_PBKDF2_HMAC(
        password.c_str(), password.length(),
        salt.data(), salt.size(),
        iterations,
        EVP_sha256(),
        key_length,
        derived_key.data()
    ) != 1) {
        throw std::runtime_error("PBKDF2 key derivation failed");
    }

    return derived_key;
}

std::vector<uint8_t> KeyGenerator::hkdf(
    const std::vector<uint8_t>& input_key,
    const std::vector<uint8_t>& salt,
    const std::vector<uint8_t>& info,
    size_t output_length
) {
    std::vector<uint8_t> output_key(output_length);

    EVP_PKEY_CTX* pctx = EVP_PKEY_CTX_new_id(EVP_PKEY_HKDF, nullptr);
    if (!pctx) {
        throw std::runtime_error("Failed to create HKDF context");
    }

    try {
        if (EVP_PKEY_derive_init(pctx) <= 0) {
            throw std::runtime_error("HKDF initialization failed");
        }

        if (EVP_PKEY_CTX_set_hkdf_md(pctx, EVP_sha256()) <= 0) {
            throw std::runtime_error("Failed to set HKDF hash function");
        }

        if (EVP_PKEY_CTX_set1_hkdf_key(pctx, input_key.data(), input_key.size()) <= 0) {
            throw std::runtime_error("Failed to set HKDF input key");
        }

        if (!salt.empty()) {
            if (EVP_PKEY_CTX_set1_hkdf_salt(pctx, salt.data(), salt.size()) <= 0) {
                throw std::runtime_error("Failed to set HKDF salt");
            }
        }

        if (!info.empty()) {
            if (EVP_PKEY_CTX_add1_hkdf_info(pctx, info.data(), info.size()) <= 0) {
                throw std::runtime_error("Failed to set HKDF info");
            }
        }

        size_t out_len = output_length;
        if (EVP_PKEY_derive(pctx, output_key.data(), &out_len) <= 0) {
            throw std::runtime_error("HKDF key derivation failed");
        }

        EVP_PKEY_CTX_free(pctx);
        return output_key;

    } catch (...) {
        EVP_PKEY_CTX_free(pctx);
        throw;
    }
}

std::vector<uint8_t> KeyGenerator::randomBytes(size_t length) {
    std::vector<uint8_t> bytes(length);
    
    if (RAND_bytes(bytes.data(), length) != 1) {
        throw std::runtime_error("Failed to generate random bytes");
    }

    return bytes;
}

} // namespace vpn_crypto