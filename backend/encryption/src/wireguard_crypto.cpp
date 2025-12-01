#include "../include/vpn_crypto.h"
#include <sodium.h>
#include <stdexcept>
#include <cstring>

namespace vpn_crypto {

WireGuardCrypto::WireGuardCrypto() {
    if (sodium_init() < 0) {
        throw std::runtime_error("Failed to initialize libsodium");
    }
}

WireGuardCrypto::~WireGuardCrypto() {}

WireGuardCrypto::KeyPair WireGuardCrypto::generateKeyPair() {
    KeyPair keypair;
    keypair.public_key.resize(crypto_box_PUBLICKEYBYTES);
    keypair.private_key.resize(crypto_box_SECRETKEYBYTES);

    if (crypto_box_keypair(keypair.public_key.data(), keypair.private_key.data()) != 0) {
        throw std::runtime_error("Failed to generate Curve25519 keypair");
    }

    return keypair;
}

std::vector<uint8_t> WireGuardCrypto::keyExchange(
    const std::vector<uint8_t>& private_key,
    const std::vector<uint8_t>& public_key
) {
    if (private_key.size() != crypto_box_SECRETKEYBYTES) {
        throw std::invalid_argument("Invalid private key size");
    }
    if (public_key.size() != crypto_box_PUBLICKEYBYTES) {
        throw std::invalid_argument("Invalid public key size");
    }

    std::vector<uint8_t> shared_secret(crypto_scalarmult_BYTES);

    if (crypto_scalarmult(shared_secret.data(), private_key.data(), public_key.data()) != 0) {
        throw std::runtime_error("Key exchange failed");
    }

    return shared_secret;
}

std::vector<uint8_t> WireGuardCrypto::encryptChaCha20(
    const std::vector<uint8_t>& plaintext,
    const std::vector<uint8_t>& key,
    const std::vector<uint8_t>& nonce,
    std::vector<uint8_t>& tag
) {
    if (key.size() != crypto_aead_chacha20poly1305_IETF_KEYBYTES) {
        throw std::invalid_argument("Invalid key size for ChaCha20-Poly1305");
    }
    if (nonce.size() != crypto_aead_chacha20poly1305_IETF_NPUBBYTES) {
        throw std::invalid_argument("Invalid nonce size for ChaCha20-Poly1305");
    }

    std::vector<uint8_t> ciphertext(plaintext.size() + crypto_aead_chacha20poly1305_IETF_ABYTES);
    unsigned long long ciphertext_len;

    if (crypto_aead_chacha20poly1305_ietf_encrypt(
        ciphertext.data(), &ciphertext_len,
        plaintext.data(), plaintext.size(),
        nullptr, 0, // No additional data
        nullptr, // Will use internal nonce
        nonce.data(),
        key.data()
    ) != 0) {
        throw std::runtime_error("ChaCha20-Poly1305 encryption failed");
    }

    ciphertext.resize(ciphertext_len);
    
    // Extract tag (last 16 bytes)
    tag.assign(
        ciphertext.end() - crypto_aead_chacha20poly1305_IETF_ABYTES,
        ciphertext.end()
    );
    
    // Remove tag from ciphertext
    ciphertext.resize(ciphertext.size() - crypto_aead_chacha20poly1305_IETF_ABYTES);

    return ciphertext;
}

std::vector<uint8_t> WireGuardCrypto::decryptChaCha20(
    const std::vector<uint8_t>& ciphertext,
    const std::vector<uint8_t>& key,
    const std::vector<uint8_t>& nonce,
    const std::vector<uint8_t>& tag
) {
    if (key.size() != crypto_aead_chacha20poly1305_IETF_KEYBYTES) {
        throw std::invalid_argument("Invalid key size for ChaCha20-Poly1305");
    }
    if (nonce.size() != crypto_aead_chacha20poly1305_IETF_NPUBBYTES) {
        throw std::invalid_argument("Invalid nonce size for ChaCha20-Poly1305");
    }

    // Combine ciphertext and tag
    std::vector<uint8_t> combined(ciphertext.size() + tag.size());
    std::copy(ciphertext.begin(), ciphertext.end(), combined.begin());
    std::copy(tag.begin(), tag.end(), combined.begin() + ciphertext.size());

    std::vector<uint8_t> plaintext(ciphertext.size());
    unsigned long long plaintext_len;

    if (crypto_aead_chacha20poly1305_ietf_decrypt(
        plaintext.data(), &plaintext_len,
        nullptr, // No secret nonce
        combined.data(), combined.size(),
        nullptr, 0, // No additional data
        nonce.data(),
        key.data()
    ) != 0) {
        throw std::runtime_error("ChaCha20-Poly1305 decryption failed - authentication verification failed");
    }

    plaintext.resize(plaintext_len);
    return plaintext;
}

} // namespace vpn_crypto