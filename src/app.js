const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../public')));

app.get('/api', (req, res) => {
    res.json({
        message: 'API ProductManager funcionando correctamente'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

module.exports = app;