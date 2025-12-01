from flask import Flask, request, jsonify
from wireguard_manager import WireGuardManager
import psycopg2
import os

app = Flask(__name__)
wg_manager = WireGuardManager()

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': 5432,
    'database': 'vpn_system',
    'user': os.getenv('DB_USER', 'vpn_admin'),
    'password': os.getenv('DB_PASSWORD')
}

@app.route('/generate-keys', methods=['POST'])
def generate_keys():
    """Generate per-session WireGuard keys"""
    try:
        keys = wg_manager.generate_keypair()
        return jsonify(keys), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/add-peer', methods=['POST'])
def add_peer():
    """Add VPN peer to server"""
    data = request.json
    try:
        wg_manager.add_peer(
            interface='wg0',
            public_key=data['publicKey'],
            allowed_ip=data['assignedIp']
        )
        return jsonify({'message': 'Peer added'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/remove-peer', methods=['POST'])
def remove_peer():
    """Remove VPN peer"""
    data = request.json
    try:
        wg_manager.remove_peer(
            interface='wg0',
            public_key=data['publicKey']
        )
        return jsonify({'message': 'Peer removed'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)