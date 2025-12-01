const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const geoip = require('geoip-lite');
const WebSocket = require('ws');
const vpnCrypto = require('vpn-crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: 'vpn_system',
    user: process.env.DB_USER || 'vpn_admin',
    password: process.env.DB_PASSWORD
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use('/api/', limiter);

// JWT middleware
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

// ROUTES

// 1. User Registration
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Use C++ Argon2id hashing instead of bcrypt
        const passwordHash = vpnCrypto.hashPassword(password);
        
        const result = await pool.query(
            'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING user_id, email',
            [email, passwordHash]
        );

        res.status(201).json({ 
            message: 'User created', 
            user: result.rows[0] 
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: 'Registration failed' });
    }
});


// 2. User Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const result = await pool.query(
            'SELECT user_id, email, password_hash, is_active FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];
        
        if (!user.is_active) {
            return res.status(403).json({ error: 'Account disabled' });
        }

        // Use C++ Argon2id verification
        const validPassword = vpnCrypto.verifyPassword(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        await pool.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
            [user.user_id]
        );

        const token = jwt.sign(
            { userId: user.user_id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, userId: user.user_id, email: user.email });
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});6

// 3. Get Available Servers
app.get('/api/servers', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT server_id, location, country_code, ip_address, 
                   protocol_support, current_load, max_connections,
                   ROUND((current_load::DECIMAL / max_connections) * 100, 2) as load_percentage
            FROM servers 
            WHERE is_active = TRUE
            ORDER BY location
        `);

        res.json({ servers: result.rows });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch servers' });
    }
});

// 4. Find Nearest Server (Geographic Routing)
app.get('/api/servers/nearest', authenticateToken, async (req, res) => {
    try {
        const clientIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
        const geo = geoip.lookup(clientIp);

        if (!geo) {
            return res.status(400).json({ error: 'Cannot determine location' });
        }

        const result = await pool.query(
            'SELECT * FROM find_nearest_server($1, $2)',
            [geo.ll[0], geo.ll[1]]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No servers available' });
        }

        const serverDetails = await pool.query(
            'SELECT * FROM servers WHERE server_id = $1',
            [result.rows[0].server_id]
        );

        res.json({ 
            nearest: serverDetails.rows[0],
            distance_km: result.rows[0].distance_km
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to find nearest server' });
    }
});

// 5. Connect to VPN
// Update connection endpoint to use C++ WireGuard key generation
app.post('/api/connect', authenticateToken, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { serverId, protocol } = req.body;
        const userId = req.user.userId;
        const clientIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress;

        // Check server availability
        const server = await client.query(
            'SELECT * FROM servers WHERE server_id = $1 AND is_active = TRUE FOR UPDATE',
            [serverId]
        );

        if (server.rows.length === 0 || server.rows[0].current_load >= server.rows[0].max_connections) {
            await client.query('ROLLBACK');
            return res.status(503).json({ error: 'Server unavailable' });
        }

        // Use C++ to generate WireGuard keys
        const keypair = vpnCrypto.generateWireGuardKeyPair();

        // Assign IP from pool
        const assignedIp = `10.8.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

        // Create connection
        const connection = await client.query(`
            INSERT INTO connections 
            (user_id, server_id, assigned_ip, protocol, wireguard_public_key, 
             wireguard_private_key, client_ip, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
            RETURNING connection_id, assigned_ip
        `, [userId, serverId, assignedIp, protocol, keypair.publicKey, keypair.privateKey, clientIp]);

        // Update server load
        await client.query(
            'UPDATE servers SET current_load = current_load + 1 WHERE server_id = $1',
            [serverId]
        );

        // Log connection with encrypted data
        await client.query(
            'INSERT INTO connection_logs (connection_id, event_type) VALUES ($1, $2)',
            [connection.rows[0].connection_id, 'connect']
        );

        await client.query('COMMIT');

        res.json({
            connectionId: connection.rows[0].connection_id,
            assignedIp: connection.rows[0].assigned_ip,
            publicKey: keypair.publicKey,
            privateKey: keypair.privateKey,
            serverIp: server.rows[0].ip_address
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Connection error:', error);
        res.status(500).json({ error: 'Connection failed' });
    } finally {
        client.release();
    }
}); 
// 6. Disconnect from VPN
app.post('/api/disconnect', authenticateToken, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { connectionId } = req.body;

        const connection = await client.query(
            'SELECT server_id FROM connections WHERE connection_id = $1 AND user_id = $2',
            [connectionId, req.user.userId]
        );

        if (connection.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Connection not found' });
        }

        await client.query(
            'UPDATE connections SET end_time = CURRENT_TIMESTAMP, status = $1 WHERE connection_id = $2',
            ['disconnected', connectionId]
        );

        await client.query(
            'UPDATE servers SET current_load = current_load - 1 WHERE server_id = $1',
            [connection.rows[0].server_id]
        );

        await client.query(
            'INSERT INTO connection_logs (connection_id, event_type) VALUES ($1, $2)',
            [connectionId, 'disconnect']
        );

        await client.query('COMMIT');

        res.json({ message: 'Disconnected successfully' });

    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Disconnect failed' });
    } finally {
        client.release();
    }
});

// 7. Admin: Get Statistics (REMOVE role check for now)
app.get('/api/admin/stats', authenticateToken, async (req, res) => {
    try {
        
        // For now, any authenticated user can access for testing
        
        const stats = await pool.query(`
            SELECT 
                (SELECT COUNT(*) FROM users WHERE is_active = TRUE) as active_users,
                (SELECT COUNT(*) FROM connections WHERE status = 'active') as active_connections,
                (SELECT COUNT(*) FROM servers WHERE is_active = TRUE) as active_servers,
                (SELECT COALESCE(SUM(data_transferred), 0) FROM connection_logs) as total_data_transferred
        `);

        const serverLoads = await pool.query(`
            SELECT server_id, location, country_code, current_load, max_connections
            FROM servers WHERE is_active = TRUE
        `);

        res.json({
            overview: stats.rows[0],
            servers: serverLoads.rows
        });

    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// WebSocket for real-time connection status
const wss = new WebSocket.Server({ noServer: true });

wss.on('connection', (ws) => {
    ws.on('message', async (message) => {
        const data = JSON.parse(message);
        
        if (data.type === 'subscribe') {
            // Send real-time updates for connection status
            setInterval(async () => {
                const result = await pool.query(
                    'SELECT status FROM connections WHERE connection_id = $1',
                    [data.connectionId]
                );
                
                ws.send(JSON.stringify({ 
                    type: 'status', 
                    status: result.rows[0]?.status 
                }));
            }, 5000);
        }
    });
});

const server = app.listen(PORT, () => {
    console.log(`VPN API running on port ${PORT}`);
});

server.on('upgrade', (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
    });
});

module.exports = app; // For testing
