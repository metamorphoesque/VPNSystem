{
  "targets": [
    {
      "target_name": "vpn_crypto",
      "sources": [
        "src/node_addon.cpp",
        "src/aes_encryption.cpp",
        "src/wireguard_crypto.cpp",
        "src/key_generator.cpp",
        "src/rsa_handler.cpp",
        "src/hash_functions.cpp",
        "src/crypto_utils.cpp"
      ],
      "include_dirs": [
        "include",
        "<!@(node -p \"require('node-addon-api').include\")"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "libraries": [
        "-lssl",
        "-lcrypto",
        "-lsodium"
      ],
      "cflags!": [ "-fno-exceptions" ],
      "cflags_cc!": [ "-fno-exceptions" ],
      "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ],
      "conditions": [
        ["OS=='win'", {
          "libraries": [
            "-llibssl",
            "-llibcrypto",
            "-lsodium"
          ],
          "msvs_settings": {
            "VCCLCompilerTool": {
              "ExceptionHandling": 1
            }
          }
        }],
        ["OS=='mac'", {
          "xcode_settings": {
            "GCC_ENABLE_CPP_EXCEPTIONS": "YES",
            "CLANG_CXX_LIBRARY": "libc++",
            "MACOSX_DEPLOYMENT_TARGET": "10.15"
          }
        }]
      ]
    }
  ]
}