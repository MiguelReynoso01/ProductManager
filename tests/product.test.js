const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

jest.setTimeout(60000);
let mongoServer;
let app;
let token;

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

    token = response.body.token;
});

describe('Pruebas de productos', () => {

    test('Debe crear un producto', async () => {
        const response = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send({
                name: 'Laptop',
                description: 'Laptop de prueba',
                price: 15000,
                stock: 5
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.product.name).toBe('Laptop');
    });

    test('Debe consultar los productos', async () => {
        const response = await request(app)
            .get('/api/products')
            .set('Authorization', `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    test('Debe impedir consultar productos sin autenticación', async () => {
        const response = await request(app)
            .get('/api/products');

        expect(response.statusCode).toBe(401);
    });

});