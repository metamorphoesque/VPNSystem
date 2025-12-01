#include <node_api.h>
#include "../include/vpn_crypto.h"
#include <vector>
#include <string>

using namespace vpn_crypto;

// Helper function to convert napi_value to std::vector<uint8_t>
std::vector<uint8_t> napiToVector(napi_env env, napi_value value) {
    void* data;
    size_t length;
    napi_get_buffer_info(env, value, &data, &length);
    
    std::vector<uint8_t> result(length);
    std::memcpy(result.data(), data, length);
    
    return result;
}

// Helper function to convert std::vector<uint8_t> to napi_value
napi_value vectorToNapi(napi_env env, const std::vector<uint8_t>& vec) {
    napi_value buffer;
    void* data;
    napi_create_buffer_copy(env, vec.size(), vec.data(), &data, &buffer);
    return buffer;
}

// Helper function to convert std::string to napi_value
napi_value stringToNapi(napi_env env, const std::string& str) {
    napi_value result;
    napi_create_string_utf8(env, str.c_str(), str.length(), &result);
    return result;
}

// Helper function to convert napi_value to std::string
std::string napiToString(napi_env env, napi_value value) {
    size_t length;
    napi_get_value_string_utf8(env, value, nullptr, 0, &length);
    
    std::string result(length, '\0');
    napi_get_value_string_utf8(env, value, &result[0], length + 1, &length);
    
    return result;
}

// AES-256-GCM Encryption
napi_value AESEncrypt(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 3) {
        napi_throw_error(env, nullptr, "Expected 3 arguments: plaintext, key, iv");
        return nullptr;
    }
    
    try {
        AESEncryption aes;
        
        auto plaintext = napiToVector(env, args[0]);
        auto key = napiToVector(env, args[1]);
        auto iv = napiToVector(env, args[2]);
        
        std::vector<uint8_t> tag;
        auto ciphertext = aes.encrypt(plaintext, key, iv, tag);
        
        // Create result object
        napi_value result;
        napi_create_object(env, &result);
        
        napi_value ciphertext_buf = vectorToNapi(env, ciphertext);
        napi_value tag_buf = vectorToNapi(env, tag);
        
        napi_set_named_property(env, result, "ciphertext", ciphertext_buf);
        napi_set_named_property(env, result, "tag", tag_buf);
        
        return result;
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// AES-256-GCM Decryption
napi_value AESDecrypt(napi_env env, napi_callback_info info) {
    size_t argc = 4;
    napi_value args[4];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 4) {
        napi_throw_error(env, nullptr, "Expected 4 arguments: ciphertext, key, iv, tag");
        return nullptr;
    }
    
    try {
        AESEncryption aes;
        
        auto ciphertext = napiToVector(env, args[0]);
        auto key = napiToVector(env, args[1]);
        auto iv = napiToVector(env, args[2]);
        auto tag = napiToVector(env, args[3]);
        
        auto plaintext = aes.decrypt(ciphertext, key, iv, tag);
        
        return vectorToNapi(env, plaintext);
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Generate AES Key
napi_value GenerateAESKey(napi_env env, napi_callback_info info) {
    try {
        AESEncryption aes;
        auto key = aes.generateKey();
        return vectorToNapi(env, key);
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Generate WireGuard KeyPair
napi_value GenerateWireGuardKeyPair(napi_env env, napi_callback_info info) {
    try {
        WireGuardCrypto wg;
        auto keypair = wg.generateKeyPair();
        
        napi_value result;
        napi_create_object(env, &result);
        
        napi_value public_key = vectorToNapi(env, keypair.public_key);
        napi_value private_key = vectorToNapi(env, keypair.private_key);
        
        // Convert to base64 for easier storage
        std::string pub_b64 = CryptoUtils::toBase64(keypair.public_key);
        std::string priv_b64 = CryptoUtils::toBase64(keypair.private_key);
        
        napi_set_named_property(env, result, "publicKey", stringToNapi(env, pub_b64));
        napi_set_named_property(env, result, "privateKey", stringToNapi(env, priv_b64));
        
        return result;
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// ChaCha20-Poly1305 Encryption
napi_value ChaCha20Encrypt(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 3) {
        napi_throw_error(env, nullptr, "Expected 3 arguments: plaintext, key, nonce");
        return nullptr;
    }
    
    try {
        WireGuardCrypto wg;
        
        auto plaintext = napiToVector(env, args[0]);
        auto key = napiToVector(env, args[1]);
        auto nonce = napiToVector(env, args[2]);
        
        std::vector<uint8_t> tag;
        auto ciphertext = wg.encryptChaCha20(plaintext, key, nonce, tag);
        
        napi_value result;
        napi_create_object(env, &result);
        
        napi_value ciphertext_buf = vectorToNapi(env, ciphertext);
        napi_value tag_buf = vectorToNapi(env, tag);
        
        napi_set_named_property(env, result, "ciphertext", ciphertext_buf);
        napi_set_named_property(env, result, "tag", tag_buf);
        
        return result;
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// SHA-256 Hash
napi_value SHA256Hash(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 1) {
        napi_throw_error(env, nullptr, "Expected 1 argument: data");
        return nullptr;
    }
    
    try {
        auto data = napiToVector(env, args[0]);
        auto hash = HashFunctions::sha256(data);
        
        // Return as hex string
        std::string hex = CryptoUtils::toHex(hash);
        return stringToNapi(env, hex);
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Hash Password with Argon2id
napi_value HashPassword(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 1) {
        napi_throw_error(env, nullptr, "Expected 1 argument: password");
        return nullptr;
    }
    
    try {
        std::string password = napiToString(env, args[0]);
        std::string hash = HashFunctions::hashPassword(password);
        
        return stringToNapi(env, hash);
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Verify Password Hash
napi_value VerifyPassword(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 2) {
        napi_throw_error(env, nullptr, "Expected 2 arguments: password, hash");
        return nullptr;
    }
    
    try {
        std::string password = napiToString(env, args[0]);
        std::string hash = napiToString(env, args[1]);
        
        bool valid = HashFunctions::verifyPassword(password, hash);
        
        napi_value result;
        napi_get_boolean(env, valid, &result);
        
        return result;
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Generate Random Bytes
napi_value GenerateRandomBytes(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 1) {
        napi_throw_error(env, nullptr, "Expected 1 argument: length");
        return nullptr;
    }
    
    try {
        int32_t length;
        napi_get_value_int32(env, args[0], &length);
        
        auto bytes = KeyGenerator::randomBytes(length);
        
        return vectorToNapi(env, bytes);
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// PBKDF2 Key Derivation
napi_value PBKDF2Derive(napi_env env, napi_callback_info info) {
    size_t argc = 4;
    napi_value args[4];
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    
    if (argc < 4) {
        napi_throw_error(env, nullptr, "Expected 4 arguments: password, salt, iterations, keyLength");
        return nullptr;
    }
    
    try {
        std::string password = napiToString(env, args[0]);
        auto salt = napiToVector(env, args[1]);
        
        int32_t iterations, keyLength;
        napi_get_value_int32(env, args[2], &iterations);
        napi_get_value_int32(env, args[3], &keyLength);
        
        auto key = KeyGenerator::pbkdf2(password, salt, iterations, keyLength);
        
        return vectorToNapi(env, key);
        
    } catch (const std::exception& e) {
        napi_throw_error(env, nullptr, e.what());
        return nullptr;
    }
}

// Module initialization
napi_value Init(napi_env env, napi_value exports) {
    // AES functions
    napi_property_descriptor aes_encrypt = {
        "aesEncrypt", nullptr, AESEncrypt, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor aes_decrypt = {
        "aesDecrypt", nullptr, AESDecrypt, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor generate_aes_key = {
        "generateAESKey", nullptr, GenerateAESKey, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    
    // WireGuard functions
    napi_property_descriptor generate_wg_keypair = {
        "generateWireGuardKeyPair", nullptr, GenerateWireGuardKeyPair, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor chacha20_encrypt = {
        "chaCha20Encrypt", nullptr, ChaCha20Encrypt, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    
    // Hash functions
    napi_property_descriptor sha256_hash = {
        "sha256", nullptr, SHA256Hash, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor hash_password = {
        "hashPassword", nullptr, HashPassword, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor verify_password = {
        "verifyPassword", nullptr, VerifyPassword, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    
    // Utility functions
    napi_property_descriptor generate_random = {
        "generateRandomBytes", nullptr, GenerateRandomBytes, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    napi_property_descriptor pbkdf2_derive = {
        "pbkdf2", nullptr, PBKDF2Derive, nullptr, nullptr, nullptr, napi_default, nullptr
    };
    
    napi_property_descriptor descriptors[] = {
        aes_encrypt, aes_decrypt, generate_aes_key,
        generate_wg_keypair, chacha20_encrypt,
        sha256_hash, hash_password, verify_password,
        generate_random, pbkdf2_derive
    };
    
    napi_define_properties(env, exports, sizeof(descriptors) / sizeof(descriptors[0]), descriptors);
    
    return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)