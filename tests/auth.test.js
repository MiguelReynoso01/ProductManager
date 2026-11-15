const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

jest.setTimeout(60000);
let mongoServer;
let app;

beforeAll(async () => {
    process.env.JWT_SECRET = 'clave_de_prueba_productmanager';

    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri(), {
    runtimeAdapters: {
        os: require('os')
    }
});

    app = require('../src/app');
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await mongoose.connection.dropDatabase();
});

describe('Pruebas de autenticación', () => {

    test('Debe registrar un usuario correctamente', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Usuario de prueba',
                email: 'prueba@test.com',
                password: '123456'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe(
            'Usuario registrado correctamente'
        );
    });

    test('Debe iniciar sesión y devolver un token', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Usuario de prueba',
                email: 'prueba@test.com',
                password: '123456'
            });

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'prueba@test.com',
                password: '123456'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
    });

    test('Debe rechazar credenciales incorrectas', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'inexistente@test.com',
                password: 'incorrecta'
            });

        expect(response.statusCode).toBe(401);
    });

});