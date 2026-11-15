const Product = require('../models/Product');

// Obtener productos del usuario
const getProducts = async (req, res) => {
    try {
        const products = await Product.find({ user: req.user.id });

        res.json(products);
    } catch (error) {
        res.status(500).json({
            message: 'Error al obtener productos',
            error: error.message
        });
    }
};

// Crear producto
const createProduct = async (req, res) => {
    try {
        const { name, description, price, stock } = req.body;

        if (!name || price === undefined) {
            return res.status(400).json({
                message: 'El nombre y el precio son obligatorios'
            });
        }

        const product = await Product.create({
            name,
            description,
            price,
            stock,
            user: req.user.id
        });

        res.status(201).json({
            message: 'Producto creado correctamente',
            product
        });
    } catch (error) {
        res.status(400).json({
            message: 'Error al crear producto',
            error: error.message
        });
    }
};

// Actualizar producto
const updateProduct = async (req, res) => {
    try {
        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            req.body,
            { new: true, runValidators: true }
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
        res.status(400).json({
            message: 'Error al actualizar producto',
            error: error.message
        });
    }
};

// Eliminar producto
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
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
        res.status(500).json({
            message: 'Error al eliminar producto',
            error: error.message
        });
    }
};

module.exports = {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
};