#include "../include/vpn_crypto.h"
#include <openssl/bio.h>
#include <openssl/evp.h>
#include <openssl/buffer.h>
#include <sodium.h>
#include <sstream>
#include <iomanip>
#include <algorithm>

namespace vpn_crypto {

std::string CryptoUtils::toBase64(const std::vector<uint8_t>& data) {
    BIO* bio = BIO_new(BIO_s_mem());
    BIO* b64 = BIO_new(BIO_f_base64());
    bio = BIO_push(b64, bio);
    
    BIO_set_flags(bio, BIO_FLAGS_BASE64_NO_NL);
    BIO_write(bio, data.data(), data.size());
    BIO_flush(bio);
    
    BUF_MEM* buffer_ptr;
    BIO_get_mem_ptr(bio, &buffer_ptr);
    
    std::string result(buffer_ptr->data, buffer_ptr->length);
    BIO_free_all(bio);
    
    return result;
}

std::vector<uint8_t> CryptoUtils::fromBase64(const std::string& base64) {
    BIO* bio = BIO_new_mem_buf(base64.data(), base64.length());
    BIO* b64 = BIO_new(BIO_f_base64());
    bio = BIO_push(b64, bio);
    
    BIO_set_flags(bio, BIO_FLAGS_BASE64_NO_NL);
    
    std::vector<uint8_t> result(base64.length());
    int decoded_length = BIO_read(bio, result.data(), base64.length());
    
    BIO_free_all(bio);
    
    if (decoded_length < 0) {
        throw std::runtime_error("Base64 decoding failed");
    }
    
    result.resize(decoded_length);
    return result;
}

std::string CryptoUtils::toHex(const std::vector<uint8_t>& data) {
    std::ostringstream oss;
    oss << std::hex << std::setfill('0');
    
    for (uint8_t byte : data) {
        oss << std::setw(2) << static_cast<int>(byte);
    }
    
    return oss.str();
}

std::vector<uint8_t> CryptoUtils::fromHex(const std::string& hex) {
    if (hex.length() % 2 != 0) {
        throw std::invalid_argument("Hex string must have even length");
    }
    
    std::vector<uint8_t> result;
    result.reserve(hex.length() / 2);
    
    for (size_t i = 0; i < hex.length(); i += 2) {
        std::string byte_string = hex.substr(i, 2);
        uint8_t byte = static_cast<uint8_t>(std::strtol(byte_string.c_str(), nullptr, 16));
        result.push_back(byte);
    }
    
    return result;
}

bool CryptoUtils::constantTimeCompare(
    const std::vector<uint8_t>& a,
    const std::vector<uint8_t>& b
) {
    if (a.size() != b.size()) {
        return false;
    }
    
    // Use libsodium's constant-time comparison
    return sodium_memcmp(a.data(), b.data(), a.size()) == 0;
}

} // namespace vpn_crypto