const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

jest.setTimeout(60000);
let mongoServer;
let app;

beforeAll(async () => {
    process.env.JWT_SECRET = 'clave_de_prueba_productmanager';
    process.env.CORS_ORIGINS = 'https://trusted.example';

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
        expect(response.body.user.role).toBe('user');

        const user = await User.findOne({ email: 'prueba@test.com' });
        expect(user.role).toBe('user');
    });

    test('Debe ignorar un rol admin enviado durante el registro', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Usuario de prueba',
                email: 'rol@test.com',
                password: '123456',
                role: 'admin'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.user.role).toBe('user');
        expect((await User.findOne({ email: 'rol@test.com' })).role).toBe('user');
    });

    test.each([
        [{ name: 'A', email: 'valido@test.com', password: '123456' }],
        [{ name: 'Usuario', email: 'correo-invalido', password: '123456' }],
        [{ name: 'Usuario', email: 'valido@test.com', password: '123' }],
        [{ name: 'Usuario', email: 'valido@test.com', password: 'a'.repeat(73) }]
    ])('Debe rechazar datos de registro inválidos', async body => {
        const response = await request(app)
            .post('/api/auth/register')
            .send(body);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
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

    test('Debe normalizar el correo al registrar e iniciar sesión', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Usuario de prueba',
                email: '  PRUEBA@test.com ',
                password: '123456'
            });

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'Prueba@Test.com',
                password: '123456'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.user.email).toBe('prueba@test.com');
    });

    test('Las cuentas existentes sin role conservan el acceso como user', async () => {
        await User.collection.insertOne({
            name: 'Usuario anterior',
            email: 'anterior@test.com',
            password: await bcrypt.hash('123456', 10)
        });

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'anterior@test.com',
                password: '123456'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.user.role).toBe('user');

        const productsResponse = await request(app)
            .get('/api/products')
            .set('Authorization', `Bearer ${response.body.token}`);
        expect(productsResponse.statusCode).toBe(200);
    });

    test('Debe responder JSON seguro ante JSON malformado', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .set('Content-Type', 'application/json')
            .send('{');

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe('El cuerpo de la solicitud contiene JSON inválido');
        expect(response.body.error).toBeUndefined();
    });

    test('CORS solo permite orígenes configurados', async () => {
        const allowed = await request(app)
            .get('/api')
            .set('Origin', 'https://trusted.example');
        const blocked = await request(app)
            .get('/api')
            .set('Origin', 'https://untrusted.example');

        expect(allowed.headers['access-control-allow-origin']).toBe('https://trusted.example');
        expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
    });

});