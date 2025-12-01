#ifndef VPN_CRYPTO_H
#define VPN_CRYPTO_H

#include <string>
#include <vector>
#include <cstdint>
#include <memory>

namespace vpn_crypto {

// AES-256-GCM Encryption
class AESEncryption {
public:
    AESEncryption();
    ~AESEncryption();

    // Encrypt data using AES-256-GCM
    std::vector<uint8_t> encrypt(
        const std::vector<uint8_t>& plaintext,
        const std::vector<uint8_t>& key,
        const std::vector<uint8_t>& iv,
        std::vector<uint8_t>& tag
    );

    // Decrypt data using AES-256-GCM
    std::vector<uint8_t> decrypt(
        const std::vector<uint8_t>& ciphertext,
        const std::vector<uint8_t>& key,
        const std::vector<uint8_t>& iv,
        const std::vector<uint8_t>& tag
    );

    // Generate random key
    std::vector<uint8_t> generateKey();
    
    // Generate random IV
    std::vector<uint8_t> generateIV();
};

// WireGuard Cryptography (Curve25519, ChaCha20-Poly1305)
class WireGuardCrypto {
public:
    WireGuardCrypto();
    ~WireGuardCrypto();

    struct KeyPair {
        std::vector<uint8_t> public_key;
        std::vector<uint8_t> private_key;
    };

    // Generate Curve25519 keypair
    KeyPair generateKeyPair();

    // Perform key exchange (ECDH)
    std::vector<uint8_t> keyExchange(
        const std::vector<uint8_t>& private_key,
        const std::vector<uint8_t>& public_key
    );

    // Encrypt with ChaCha20-Poly1305
    std::vector<uint8_t> encryptChaCha20(
        const std::vector<uint8_t>& plaintext,
        const std::vector<uint8_t>& key,
        const std::vector<uint8_t>& nonce,
        std::vector<uint8_t>& tag
    );

    // Decrypt with ChaCha20-Poly1305
    std::vector<uint8_t> decryptChaCha20(
        const std::vector<uint8_t>& ciphertext,
        const std::vector<uint8_t>& key,
        const std::vector<uint8_t>& nonce,
        const std::vector<uint8_t>& tag
    );
};

// RSA Key Management
class RSAHandler {
public:
    RSAHandler(int keySize = 4096);
    ~RSAHandler();

    struct RSAKeyPair {
        std::string public_key_pem;
        std::string private_key_pem;
	};

    // Generate RSA keypair
    RSAKeyPair generateKeyPair();

    // Encrypt with RSA public key
    std::vector<uint8_t> encryptPublic(
        const std::vector<uint8_t>& plaintext,
        const std::string& public_key_pem
    );

    // Decrypt with RSA private key
    std::vector<uint8_t> decryptPrivate(
        const std::vector<uint8_t>& ciphertext,
        const std::string& private_key_pem
    );

    // Sign data
    std::vector<uint8_t> sign(
        const std::vector<uint8_t>& data,
        const std::string& private_key_pem
    );

    // Verify signature
    bool verify(
        const std::vector<uint8_t>& data,
        const std::vector<uint8_t>& signature,
        const std::string& public_key_pem
    );

private:
    int key_size_;
};

// Cryptographic Hash Functions
class HashFunctions {
public:
    // SHA-256 hash
    static std::vector<uint8_t> sha256(const std::vector<uint8_t>& data);
    
    // SHA-512 hash
    static std::vector<uint8_t> sha512(const std::vector<uint8_t>& data);
    
    // BLAKE2b hash (faster alternative)
    static std::vector<uint8_t> blake2b(
        const std::vector<uint8_t>& data,
        size_t hash_size = 64
    );
    
    // HMAC-SHA256
    static std::vector<uint8_t> hmac_sha256(
        const std::vector<uint8_t>& data,
        const std::vector<uint8_t>& key
    );
    
    // Password hashing with Argon2id
    static std::string hashPassword(
        const std::string& password,
        const std::string& salt = ""
    );
    
    // Verify password hash
    static bool verifyPassword(
        const std::string& password,
        const std::string& hash
    );
};

// Key Derivation
class KeyGenerator {
public:
    // PBKDF2 key derivation
    static std::vector<uint8_t> pbkdf2(
        const std::string& password,
        const std::vector<uint8_t>& salt,
        int iterations,
        size_t key_length
    );
    
    // HKDF key derivation
    static std::vector<uint8_t> hkdf(
        const std::vector<uint8_t>& input_key,
        const std::vector<uint8_t>& salt,
        const std::vector<uint8_t>& info,
        size_t output_length
    );
    
    // Generate cryptographically secure random bytes
    static std::vector<uint8_t> randomBytes(size_t length);
};

// Utility functions
class CryptoUtils {
public:
    // Convert bytes to base64
    static std::string toBase64(const std::vector<uint8_t>& data);
    
    // Convert base64 to bytes
    static std::vector<uint8_t> fromBase64(const std::string& base64);
    
    // Convert bytes to hex string
    static std::string toHex(const std::vector<uint8_t>& data);
    
    // Convert hex string to bytes
    static std::vector<uint8_t> fromHex(const std::string& hex);
    
    // Constant-time comparison (prevent timing attacks)
    static bool constantTimeCompare(
        const std::vector<uint8_t>& a,
        const std::vector<uint8_t>& b
    );
};

} // namespace vpn_crypto

#endif // VPN_CRYPTO_H