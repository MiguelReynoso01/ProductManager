const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        callback(null, Boolean(origin && allowedOrigins.includes(origin)));
    }
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

app.use(express.static(path.join(__dirname, '../public')));

app.get('/api', (req, res) => {
    res.json({
        message: 'API ProductManager funcionando correctamente'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

app.use('/api', (req, res, next) => {
    const error = new Error('Ruta de API no encontrada');
    error.statusCode = 404;
    next(error);
});

app.use(errorMiddleware);

module.exports = app;