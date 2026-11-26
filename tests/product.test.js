const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const User = require('../src/models/User');
const Product = require('../src/models/Product');

jest.setTimeout(60000);
let mongoServer;
let app;
let token;

const createProducts = async (products, email = 'prueba@test.com') => {
    const owner = await User.findOne({ email });
    return Product.insertMany(products.map(product => ({
        ...product,
        user: owner._id
    })));
};

const queryProducts = query => request(app)
    .get(`/api/products${query}`)
    .set('Authorization', `Bearer ${token}`);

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
        expect(Array.isArray(response.body.results)).toBe(true);
        expect(response.body.page).toBe(1);
        expect(response.body.limit).toBe(10);
        expect(response.body.totalRecords).toBe(0);
        expect(response.body.totalPages).toBe(0);
    });

    test('Debe buscar nombres parcialmente y sin distinguir mayúsculas', async () => {
        await createProducts([
            { name: 'Laptop Gamer', price: 500, stock: 3 },
            { name: 'Funda para LAPTOP', price: 25, stock: 0 },
            { name: 'Mouse', price: 50, stock: 8 }
        ]);

        const response = await queryProducts('?name=laptop');

        expect(response.statusCode).toBe(200);
        expect(response.body.results.map(product => product.name).sort()).toEqual([
            'Funda para LAPTOP',
            'Laptop Gamer'
        ]);
        expect(response.body.totalRecords).toBe(2);
    });

    test('Debe filtrar precios por rango inclusivo', async () => {
        await createProducts([
            { name: 'Barato', price: 9, stock: 1 },
            { name: 'Mínimo', price: 10, stock: 1 },
            { name: 'Medio', price: 20, stock: 1 },
            { name: 'Máximo', price: 30, stock: 1 },
            { name: 'Caro', price: 31, stock: 1 }
        ]);

        const response = await queryProducts('?minPrice=10&maxPrice=30');

        expect(response.body.results.map(product => product.name).sort()).toEqual([
            'Medio',
            'Máximo',
            'Mínimo'
        ]);
        expect(response.body.totalRecords).toBe(3);
    });

    test('Debe filtrar existencias exactas y por rango', async () => {
        await createProducts([
            { name: 'Sin stock', price: 10, stock: 0 },
            { name: 'Pocas', price: 20, stock: 2 },
            { name: 'Varias', price: 30, stock: 5 },
            { name: 'Muchas', price: 40, stock: 9 }
        ]);

        const exact = await queryProducts('?stock=0');
        const range = await queryProducts('?minStock=2&maxStock=5');

        expect(exact.body.results.map(product => product.stock)).toEqual([0]);
        expect(range.body.results.map(product => product.stock).sort()).toEqual([2, 5]);
    });

    test('Debe combinar filtros de nombre, precio y existencias', async () => {
        await createProducts([
            { name: 'Laptop Pro', price: 900, stock: 4 },
            { name: 'Laptop Air', price: 1200, stock: 4 },
            { name: 'Laptop Mini', price: 900, stock: 0 },
            { name: 'Tablet Pro', price: 900, stock: 4 }
        ]);

        const response = await queryProducts(
            '?name=laptop&minPrice=800&maxPrice=1000&minStock=1'
        );

        expect(response.body.results.map(product => product.name)).toEqual(['Laptop Pro']);
        expect(response.body.totalRecords).toBe(1);
    });

    test('Debe paginar resultados con límites y metadatos correctos', async () => {
        await createProducts(Array.from({ length: 12 }, (_, index) => ({
            name: `Producto ${index + 1}`,
            price: index + 1,
            stock: index
        })));

        const firstPage = await queryProducts('?page=1&limit=10');
        const secondPage = await queryProducts('?page=2&limit=10');

        expect(firstPage.body.results).toHaveLength(10);
        expect(firstPage.body.page).toBe(1);
        expect(firstPage.body.limit).toBe(10);
        expect(firstPage.body.totalRecords).toBe(12);
        expect(firstPage.body.totalPages).toBe(2);
        expect(secondPage.body.results).toHaveLength(2);
        expect(secondPage.body.page).toBe(2);
        expect(new Set([
            ...firstPage.body.results.map(product => product._id),
            ...secondPage.body.results.map(product => product._id)
        ]).size).toBe(12);
    });

    test.each([
        '?page=0',
        '?page=1.5',
        '?limit=0',
        '?limit=101',
        '?minPrice=-1',
        '?minPrice=20&maxPrice=10',
        '?stock=2&minStock=1',
        '?minStock=5&maxStock=2',
        '?unknown=value'
    ])('Debe rechazar parámetros de filtro/paginación inválidos: %s', async query => {
        const response = await queryProducts(query);

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
    });

    test('Los filtros de usuario respetan propiedad y admin puede filtrar globalmente', async () => {
        await createProducts([
            { name: 'Visible propio', price: 10, stock: 1 }
        ]);

        const foreignRegistration = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Segundo usuario',
                email: 'filtro-ajeno@test.com',
                password: '123456'
            });
        expect(foreignRegistration.statusCode).toBe(201);
        const foreignLogin = await request(app)
            .post('/api/auth/login')
            .send({ email: 'filtro-ajeno@test.com', password: '123456' });
        const foreignProduct = await request(app)
            .post('/api/products')
            .set('Authorization', `Bearer ${foreignLogin.body.token}`)
            .send({ name: 'Solo ajeno', price: 50, stock: 2 });
        const foreignProductId = foreignProduct.body.product._id;

        const userResults = await queryProducts('?name=Solo%20ajeno');
        expect(userResults.statusCode).toBe(200);
        expect(userResults.body.results).toEqual([]);
        expect(userResults.body.totalRecords).toBe(0);

        await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Administrador',
                email: 'admin-filtros@test.com',
                password: '123456'
            });
        await User.updateOne(
            { email: 'admin-filtros@test.com' },
            { $set: { role: 'admin' } },
            { runValidators: true }
        );
        const adminLogin = await request(app)
            .post('/api/auth/login')
            .send({ email: 'admin-filtros@test.com', password: '123456' });
        const adminResults = await request(app)
            .get('/api/products?name=Solo%20ajeno')
            .set('Authorization', `Bearer ${adminLogin.body.token}`);

        expect(adminResults.statusCode).toBe(200);
        expect(adminResults.body.results.map(product => product._id)).toContain(foreignProductId);
        expect(adminResults.body.totalRecords).toBe(1);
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
        expect(secondUserList.body.results).toEqual([]);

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
        expect(list.body.results.some(product => product._id === productId)).toBe(true);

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