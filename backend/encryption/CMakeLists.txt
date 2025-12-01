cmake_minimum_required(VERSION 3.15)
project(VPNEncryption)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Find OpenSSL
find_package(OpenSSL REQUIRED)

# Find libsodium
find_library(SODIUM_LIBRARY sodium REQUIRED)

# Include directories
include_directories(${OPENSSL_INCLUDE_DIR})
include_directories(include)

# Source files
set(SOURCES
    src/aes_encryption.cpp
    src/wireguard_crypto.cpp
    src/key_generator.cpp
    src/rsa_handler.cpp
    src/hash_functions.cpp
)

# Create shared library
add_library(vpn_crypto SHARED ${SOURCES})

# Link libraries
target_link_libraries(vpn_crypto
    OpenSSL::SSL
    OpenSSL::Crypto
    ${SODIUM_LIBRARY}
)

# Node addon (optional)
add_library(vpn_crypto_addon SHARED
    src/node_addon.cpp
    ${SOURCES}
)

target_link_libraries(vpn_crypto_addon
    OpenSSL::SSL
    OpenSSL::Crypto
    ${SODIUM_LIBRARY}
)

set_target_properties(vpn_crypto_addon PROPERTIES
    PREFIX ""
    SUFFIX ".node"
)
