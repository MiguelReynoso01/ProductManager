const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const User = require('../src/models/User');
const Product = require('../src/models/Product');

jest.setTimeout(60000);
let mongoServer;
let app;
let token;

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

    test('Debe rechazar la actualización de productos de otro usuario', async () => {
        const productResponse = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Producto ajeno', price: 12 });
        const productId = productResponse.body.product._id;

        await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Segundo usuario',
                email: 'segundo@test.com',
                password: '123456'
            });
        const secondLogin = await request(app)
            .post('/api/auth/login')
            .send({ email: 'segundo@test.com', password: '123456' });
        const secondToken = secondLogin.body.token;

        const response = await request(app)
            .put(`/api/products/${productId}`)
            .set('Authorization', `Bearer ${secondToken}`)
            .send({ name: 'Intento de cambio' });

        expect(response.statusCode).toBe(404);
        const secondUserList = await request(app)
            .get('/api/products')
            .set('Authorization', `Bearer ${secondToken}`);
        expect(secondUserList.body).toEqual([]);

        const deleteResponse = await request(app)
            .delete(`/api/products/${productId}`)
            .set('Authorization', `Bearer ${secondToken}`);
        expect(deleteResponse.statusCode).toBe(404);

        const unchanged = await Product.findById(productId);
        expect(unchanged.name).toBe('Producto ajeno');
    });

    test('Debe impedir cambiar el propietario mediante el body', async () => {
        const productResponse = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Producto propio', price: 12 });
        const productId = productResponse.body.product._id;

        const response = await request(app)
            .put(`/api/products/${productId}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Cambio', user: new mongoose.Types.ObjectId().toString() });

        expect(response.statusCode).toBe(400);
        const unchanged = await Product.findById(productId);
        const owner = await User.findOne({ email: 'prueba@test.com' });
        expect(unchanged.name).toBe('Producto propio');
        expect(unchanged.user.toString()).toBe(owner._id.toString());
    });

    test.each([
        [{ name: ' ', price: 1 }],
        [{ name: 'Válido', price: -1 }],
        [{ name: 'Válido', price: '1' }],
        [{ name: 'Válido', price: 1, stock: -1 }],
        [{ name: 'Válido', price: 1, user: 'usuario-ajeno' }]
    ])('Debe rechazar datos inválidos al crear productos', async body => {
        const response = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send(body);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
    });

    test.each([
        [{ name: '' }],
        [{ price: -1 }],
        [{}]
    ])('Debe rechazar datos inválidos al actualizar productos', async body => {
        const productResponse = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Producto válido', price: 10 });

        const response = await request(app)
            .put(`/api/products/${productResponse.body.product._id}`)
            .set('Authorization', `Bearer ${token}`)
            .send(body);

        expect(response.statusCode).toBe(400);
    });

    test('El administrador puede consultar, actualizar y eliminar productos ajenos', async () => {
        const productResponse = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Producto usuario', price: 12 });
        const productId = productResponse.body.product._id;

        await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Administrador',
                email: 'admin@test.com',
                password: '123456',
                role: 'admin'
            });
        await User.updateOne(
            { email: 'admin@test.com' },
            { $set: { role: 'admin' } },
            { runValidators: true }
        );
        const adminLogin = await request(app)
            .post('/api/auth/login')
            .send({ email: 'admin@test.com', password: '123456' });
        const adminToken = adminLogin.body.token;
        expect(adminLogin.body.user.role).toBe('admin');

        const list = await request(app)
            .get('/api/products')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(list.statusCode).toBe(200);
        expect(list.body.some(product => product._id === productId)).toBe(true);

        const update = await request(app)
            .put(`/api/products/${productId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Actualizado por admin' });
        expect(update.statusCode).toBe(200);
        expect(update.body.product.name).toBe('Actualizado por admin');

        const remove = await request(app)
            .delete(`/api/products/${productId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        expect(remove.statusCode).toBe(200);
        expect(await Product.findById(productId)).toBeNull();
    });

    test('El middleware de autorización rechaza roles no permitidos', async () => {
        await User.collection.updateOne(
            { email: 'prueba@test.com' },
            { $set: { role: 'guest' } }
        );

        const response = await request(app)
            .get('/api/products')
            .set('Authorization', `Bearer ${token}`);

        expect(response.statusCode).toBe(403);
    });

    test('Los errores de identificador se devuelven en formato JSON', async () => {
        const response = await request(app)
            .put('/api/products/id-invalido')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Cambio' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
        expect(response.body.error).toBeUndefined();
    });

});