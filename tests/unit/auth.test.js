const request = require('supertest');
const app = require('../../backend/api/server');

describe('Authentication Tests', () => {
    test('POST /api/auth/register - success', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({
                email: 'test@example.com',
                password: 'securePassword123'
            });
        
        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty('user');
    });

    test('POST /api/auth/login - invalid credentials', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'wrong@example.com',
                password: 'wrongpass'
            });
        
        expect(res.statusCode).toBe(401);
    });
});