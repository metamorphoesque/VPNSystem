const request = require('supertest');
const app = require('../../backend/api/server');

describe('VPN Connection Flow', () => {
    let token;
    let userId;

    beforeAll(async () => {
        // Register and login
        await request(app)
            .post('/api/auth/register')
            .send({ email: 'integration@test.com', password: 'test123' });
        
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ email: 'integration@test.com', password: 'test123' });
        
        token = loginRes.body.token;
        userId = loginRes.body.userId;
    });

    test('Full connection workflow', async () => {
        // Get servers
        const serversRes = await request(app)
            .get('/api/servers')
            .set('Authorization', `Bearer ${token}`);
        
        expect(serversRes.statusCode).toBe(200);
        const serverId = serversRes.body.servers[0].server_id;

        // Connect
        const connectRes = await request(app)
            .post('/api/connect')
            .set('Authorization', `Bearer ${token}`)
            .send({ serverId, protocol: 'wireguard' });
        
        expect(connectRes.statusCode).toBe(200);
        expect(connectRes.body).toHaveProperty('connectionId');

        // Disconnect
        const disconnectRes = await request(app)
            .post('/api/disconnect')
            .set('Authorization', `Bearer ${token}`)
            .send({ connectionId: connectRes.body.connectionId });
        
        expect(disconnectRes.statusCode).toBe(200);
    });
});