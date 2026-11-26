const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Registrar usuario
const register = async (req, res, next) => {
    try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            return res.status(400).json({ message: 'Datos de registro inválidos' });
        }

        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string'
            ? body.email.trim().toLowerCase()
            : '';
        const password = body.password;

        if (name.length < 2 || name.length > 80) {
            return res.status(400).json({
                message: 'El nombre debe tener entre 2 y 80 caracteres'
            });
        }

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return res.status(400).json({ message: 'El correo electrónico no es válido' });
        }

        if (
            typeof password !== 'string' ||
            password.length < 6 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'La contraseña debe tener al menos 6 caracteres y no superar 72 bytes'
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: 'Este correo ya está registrado'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            message: 'Usuario registrado correctamente',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
};

// Iniciar sesión
const login = async (req, res, next) => {
    try {
        const body = req.body;
        if (
            !body ||
            typeof body !== 'object' ||
            Array.isArray(body) ||
            typeof body.email !== 'string' ||
            typeof body.password !== 'string' ||
            !body.email.trim() ||
            !body.password
        ) {
            return res.status(400).json({
                message: 'El correo y la contraseña son obligatorios'
            });
        }

        const email = body.email.trim().toLowerCase();
        const { password } = body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: 'Correo o contraseña incorrectos'
            });
        }

        const passwordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordValid) {
            return res.status(401).json({
                message: 'Correo o contraseña incorrectos'
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        res.json({
            message: 'Inicio de sesión correcto',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = { register, login };