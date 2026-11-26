const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Acceso no autorizado'
        });
    }

    const token = authHeader.split(' ')[1];
    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            message: 'Token inválido o expirado'
        });
    }

    if (!decoded || typeof decoded.id !== 'string') {
        return res.status(401).json({
            message: 'Token inválido o expirado'
        });
    }

    try {
        const user = await User.findById(decoded.id).select('_id role');

        if (!user) {
            return res.status(401).json({
                message: 'La cuenta asociada al token no existe'
            });
        }

        req.user = {
            id: user._id.toString(),
            role: user.role || 'user'
        };
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = authMiddleware;