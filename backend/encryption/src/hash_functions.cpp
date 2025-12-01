
#include "../include/vpn_crypto.h"
#include <openssl/evp.h>
#include <openssl/hmac.h>
#include <sodium.h>
#include <stdexcept>
#include <iomanip>
#include <sstream>

namespace vpn_crypto {

std::vector<uint8_t> HashFunctions::sha256(const std::vector<uint8_t>& data) {
    std::vector<uint8_t> hash(EVP_MD_size(EVP_sha256()));
    unsigned int hash_len;

    EVP_MD_CTX* ctx = EVP_MD_CTX_new();
    if (!ctx) {
        throw std::runtime_error("Failed to create hash context");
    }

    try {
        if (EVP_DigestInit_ex(ctx, EVP_sha256(), nullptr) != 1) {
            throw std::runtime_error("SHA-256 initialization failed");
        }

        if (EVP_DigestUpdate(ctx, data.data(), data.size()) != 1) {
            throw std::runtime_error("SHA-256 update failed");
        }

        if (EVP_DigestFinal_ex(ctx, hash.data(), &hash_len) != 1) {
            throw std::runtime_error("SHA-256 finalization failed");
        }

        EVP_MD_CTX_free(ctx);
        return hash;

    } catch (...) {
        EVP_MD_CTX_free(ctx);
        throw;
    }
}

std::vector<uint8_t> HashFunctions::sha512(const std::vector<uint8_t>& data) {
    std::vector<uint8_t> hash(EVP_MD_size(EVP_sha512()));
    unsigned int hash_len;

    EVP_MD_CTX* ctx = EVP_MD_CTX_new();
    if (!ctx) {
        throw std::runtime_error("Failed to create hash context");
    }

    try {
        if (EVP_DigestInit_ex(ctx, EVP_sha512(), nullptr) != 1) {
            throw std::runtime_error("SHA-512 initialization failed");
        }

        if (EVP_DigestUpdate(ctx, data.data(), data.size()) != 1) {
            throw std::runtime_error("SHA-512 update failed");
        }

        if (EVP_DigestFinal_ex(ctx, hash.data(), &hash_len) != 1) {
            throw std::runtime_error("SHA-512 finalization failed");
        }

        EVP_MD_CTX_free(ctx);
        return hash;

    } catch (...) {
        EVP_MD_CTX_free(ctx);
        throw;
    }
}

std::vector<uint8_t> HashFunctions::blake2b(
    const std::vector<uint8_t>& data,
    size_t hash_size
) {
    if (hash_size > crypto_generichash_BYTES_MAX) {
        throw std::invalid_argument("Hash size too large for BLAKE2b");
    }

    std::vector<uint8_t> hash(hash_size);

    if (crypto_generichash(hash.data(), hash.size(),
                           data.data(), data.size(),
                           nullptr, 0) != 0) {
        throw std::runtime_error("BLAKE2b hashing failed");
    }

    return hash;
}

std::vector<uint8_t> HashFunctions::hmac_sha256(
    const std::vector<uint8_t>& data,
    const std::vector<uint8_t>& key
) {
    std::vector<uint8_t> hmac(EVP_MD_size(EVP_sha256()));
    unsigned int hmac_len;

    if (HMAC(EVP_sha256(), key.data(), key.size(),
             data.data(), data.size(),
             hmac.data(), &hmac_len) == nullptr) {
        throw std::runtime_error("HMAC-SHA256 failed");
    }

    return hmac;
}

std::string HashFunctions::hashPassword(
    const std::string& password,
    const std::string& salt
) {
    std::vector<uint8_t> salt_bytes;
    
    if (salt.empty()) {
        // Generate random salt
        salt_bytes.resize(crypto_pwhash_SALTBYTES);
        randombytes_buf(salt_bytes.data(), salt_bytes.size());
    } else {
        salt_bytes.assign(salt.begin(), salt.end());
    }

    std::vector<uint8_t> hash(crypto_pwhash_STRBYTES);

    // Use Argon2id for password hashing
    if (crypto_pwhash_str(
        reinterpret_cast<char*>(hash.data()),
        password.c_str(),
        password.length(),
        crypto_pwhash_OPSLIMIT_INTERACTIVE,
        crypto_pwhash_MEMLIMIT_INTERACTIVE
    ) != 0) {
        throw std::runtime_error("Password hashing failed - out of memory");
    }

    return std::string(reinterpret_cast<char*>(hash.data()));
}

bool HashFunctions::verifyPassword(
    const std::string& password,
    const std::string& hash
) {
    return crypto_pwhash_str_verify(
        hash.c_str(),
        password.c_str(),
        password.length()
    ) == 0;
}

} // namespace vpn_crypto