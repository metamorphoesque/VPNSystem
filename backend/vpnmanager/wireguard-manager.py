import subprocess
import nacl.public
import nacl.encoding
from cryptography.hazmat.primitives.asymmetric import x25519
from cryptography.hazmat.primitives import serialization

class WireGuardManager:
    def generate_keypair(self):
        """Generate WireGuard keypair using libsodium"""
        private_key = nacl.public.PrivateKey.generate()
        public_key = private_key.public_key
        
        return {
            'privateKey': private_key.encode(nacl.encoding.Base64Encoder).decode('utf-8'),
            'publicKey': public_key.encode(nacl.encoding.Base64Encoder).decode('utf-8')
        }
    
    def create_peer_config(self, private_key, server_public_key, server_ip, assigned_ip):
        """Generate WireGuard client configuration"""
        config = f"""[Interface]
PrivateKey = {private_key}
Address = {assigned_ip}/24
DNS = 1.1.1.1

[Peer]
PublicKey = {server_public_key}
Endpoint = {server_ip}:51820
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25
"""
        return config
    
    def add_peer(self, interface, public_key, allowed_ip):
        """Add peer to WireGuard interface"""
        cmd = [
            'wg', 'set', interface,
            'peer', public_key,
            'allowed-ips', allowed_ip
        ]
        subprocess.run(cmd, check=True)
    
    def remove_peer(self, interface, public_key):
        """Remove peer from WireGuard interface"""
        cmd = ['wg', 'set', interface, 'peer', public_key, 'remove']
        subprocess.run(cmd, check=True)