const crypto = require('./build/Release/vpn_crypto.node');

module.exports = {
    // AES-256-GCM Encryption
    aesEncrypt: (plaintext, key, iv) => {
        return crypto.aesEncrypt(plaintext, key, iv);
    },
    
    aesDecrypt: (ciphertext, key, iv, tag) => {
        return crypto.aesDecrypt(ciphertext, key, iv, tag);
    },
    
    generateAESKey: () => {
        return crypto.generateAESKey();
    },
    
    // WireGuard Cryptography
    generateWireGuardKeyPair: () => {
        return crypto.generateWireGuardKeyPair();
    },
    
    chaCha20Encrypt: (plaintext, key, nonce) => {
        return crypto.chaCha20Encrypt(plaintext, key, nonce);
    },
    
    // Hash Functions
    sha256: (data) => {
        return crypto.sha256(data);
    },
    
    hashPassword: (password) => {
        return crypto.hashPassword(password);
    },
    
    verifyPassword: (password, hash) => {
        return crypto.verifyPassword(password, hash);
    },
    
    // Utilities
    generateRandomBytes: (length) => {
        return crypto.generateRandomBytes(length);
    },
    
    pbkdf2: (password, salt, iterations, keyLength) => {
        return crypto.pbkdf2(password, salt, iterations, keyLength);
    }
};