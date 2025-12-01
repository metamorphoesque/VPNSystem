#include "../include/vpn_crypto.h"
#include <openssl/rsa.h>
#include <openssl/pem.h>
#include <openssl/err.h>
#include <openssl/evp.h>
#include <stdexcept>
#include <memory>

namespace vpn_crypto {

RSAHandler::RSAHandler(int keySize) : key_size_(keySize) {
    if (key_size_ < 2048) {
        throw std::invalid_argument("RSA key size must be at least 2048 bits");
    }
}

RSAHandler::~RSAHandler() {}

RSAHandler::RSAKeyPair RSAHandler::generateKeyPair() {
    EVP_PKEY* pkey = nullptr;
    EVP_PKEY_CTX* ctx = EVP_PKEY_CTX_new_id(EVP_PKEY_RSA, nullptr);

    if (!ctx) {
        throw std::runtime_error("Failed to create RSA context");
    }

    try {
        if (EVP_PKEY_keygen_init(ctx) <= 0)
            throw std::runtime_error("RSA key generation initialization failed");

        if (EVP_PKEY_CTX_set_rsa_keygen_bits(ctx, key_size_) <= 0)
            throw std::runtime_error("Failed to set RSA key size");

        if (EVP_PKEY_keygen(ctx, &pkey) <= 0)
            throw std::runtime_error("RSA key generation failed");

        // Export public key
        BIO* bio_public = BIO_new(BIO_s_mem());
        if (!bio_public) throw std::runtime_error("Failed to create BIO for public key");

        if (PEM_write_bio_PUBKEY(bio_public, pkey) != 1) {
            BIO_free(bio_public);
            throw std::runtime_error("Failed to write public key PEM");
        }

        BUF_MEM* public_mem = nullptr;
        BIO_get_mem_ptr(bio_public, &public_mem);

        RSAKeyPair keypair;
        keypair.public_key_pem.assign(public_mem->data, public_mem->length);
        BIO_free(bio_public);

        // Export private key
        BIO* bio_private = BIO_new(BIO_s_mem());
        if (!bio_private) throw std::runtime_error("Failed to create BIO for private key");

        if (PEM_write_bio_PrivateKey(bio_private, pkey, nullptr, nullptr, 0, nullptr, nullptr) != 1) {
            BIO_free(bio_private);
            throw std::runtime_error("Failed to write private key PEM");
        }

        BUF_MEM* private_mem = nullptr;
        BIO_get_mem_ptr(bio_private, &private_mem);

        keypair.private_key_pem.assign(private_mem->data, private_mem->length);
        BIO_free(bio_private);

        EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);

        return keypair;

    } catch (...) {
        if (pkey) EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);
        throw;
    }
}

std::vector<uint8_t> RSAHandler::encryptPublic(
    const std::vector<uint8_t>& plaintext,
    const std::string& public_key_pem
) {
    BIO* bio = BIO_new_mem_buf(public_key_pem.data(), public_key_pem.length());
    if (!bio)
        throw std::runtime_error("Failed to create BIO from public key");

    EVP_PKEY* pkey = PEM_read_bio_PUBKEY(bio, nullptr, nullptr, nullptr);
    BIO_free(bio);

    if (!pkey)
        throw std::runtime_error("Failed to load public key PEM");

    EVP_PKEY_CTX* ctx = EVP_PKEY_CTX_new(pkey, nullptr);
    if (!ctx) {
        EVP_PKEY_free(pkey);
        throw std::runtime_error("Failed to create encryption context");
    }

    try {
        if (EVP_PKEY_encrypt_init(ctx) <= 0)
            throw std::runtime_error("RSA encrypt init failed");

        if (EVP_PKEY_CTX_set_rsa_padding(ctx, RSA_PKCS1_OAEP_PADDING) <= 0)
            throw std::runtime_error("Failed to set OAEP padding");

        size_t outlen = 0;

        // First call: determine output size
        if (EVP_PKEY_encrypt(ctx, nullptr, &outlen,
                             plaintext.data(), plaintext.size()) <= 0)
            throw std::runtime_error("RSA encryption (size calc) failed");

        std::vector<uint8_t> ciphertext(outlen);

        // Second call: actual encryption
        if (EVP_PKEY_encrypt(ctx, ciphertext.data(), &outlen,
                             plaintext.data(), plaintext.size()) <= 0)
            throw std::runtime_error("RSA encryption failed");

        ciphertext.resize(outlen);

        EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);
        return ciphertext;

    } catch (...) {
        EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);
        throw;
    }
}

std::vector<uint8_t> RSAHandler::decryptPrivate(
    const std::vector<uint8_t>& ciphertext,
    const std::string& private_key_pem
) {
    BIO* bio = BIO_new_mem_buf(private_key_pem.data(), private_key_pem.length());
    if (!bio)
        throw std::runtime_error("Failed to create BIO from private key");

    EVP_PKEY* pkey = PEM_read_bio_PrivateKey(bio, nullptr, nullptr, nullptr);
    BIO_free(bio);

    if (!pkey)
        throw std::runtime_error("Failed to load private key PEM");

    EVP_PKEY_CTX* ctx = EVP_PKEY_CTX_new(pkey, nullptr);
    if (!ctx) {
        EVP_PKEY_free(pkey);
        throw std::runtime_error("Failed to create decryption context");
    }

    try {
        if (EVP_PKEY_decrypt_init(ctx) <= 0)
            throw std::runtime_error("Decrypt init failed");

        if (EVP_PKEY_CTX_set_rsa_padding(ctx, RSA_PKCS1_OAEP_PADDING) <= 0)
            throw std::runtime_error("Failed to set OAEP padding");

        size_t outlen = 0;

        if (EVP_PKEY_decrypt(ctx, nullptr, &outlen,
                             ciphertext.data(), ciphertext.size()) <= 0)
            throw std::runtime_error("RSA decrypt (size calc) failed");

        std::vector<uint8_t> plaintext(outlen);

        if (EVP_PKEY_decrypt(ctx, plaintext.data(), &outlen,
                             ciphertext.data(), ciphertext.size()) <= 0)
            throw std::runtime_error("RSA decrypt failed");

        plaintext.resize(outlen);

        EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);
        return plaintext;

    } catch (...) {
        EVP_PKEY_free(pkey);
        EVP_PKEY_CTX_free(ctx);
        throw;
    }
}

} // namespace vpn_crypto
