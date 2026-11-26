const Product = require('../models/Product');
const validateProductInput = require('../validators/productValidator');
const validateProductQuery = require('../validators/productQueryValidator');

const getProductFilter = user => (
    user.role === 'admin' ? {} : { user: user.id }
);

// Obtener productos del usuario
const getProducts = async (req, res, next) => {
    try {
        const { error, values } = validateProductQuery(req.query);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const { page, limit, filter: queryFilter } = values;
        const filter = {
            ...getProductFilter(req.user),
            ...queryFilter
        };
        const skip = (page - 1) * limit;
        const [results, totalRecords] = await Promise.all([
            Product.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Product.countDocuments(filter)
        ]);

        res.json({
            results,
            page,
            limit,
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit)
        });
    } catch (error) {
        next(error);
    }
};

// Crear producto
const createProduct = async (req, res, next) => {
    try {
        const { error, values } = validateProductInput(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const product = await Product.create({
            ...values,
            user: req.user.id
        });

        res.status(201).json({
            message: 'Producto creado correctamente',
            product
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar producto
const updateProduct = async (req, res, next) => {
    try {
        const { error, values } = validateProductInput(req.body, { partial: true });
        if (error) {
            return res.status(400).json({ message: error });
        }

        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, ...getProductFilter(req.user) },
            values,
            { returnDocument: 'after', runValidators: true }
        );

        if (!product) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json({
            message: 'Producto actualizado correctamente',
            product
        });
    } catch (error) {
        next(error);
    }
};

// Eliminar producto
const deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            ...getProductFilter(req.user)
        });

        if (!product) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json({
            message: 'Producto eliminado correctamente'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
};