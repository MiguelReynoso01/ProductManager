const allowedFields = new Set(['name', 'description', 'price', 'stock']);

const validateProductInput = (body, { partial = false } = {}) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'El cuerpo de la solicitud debe ser un objeto' };
    }

    const fields = Object.keys(body);
    if (fields.some(field => !allowedFields.has(field))) {
        return { error: 'La solicitud contiene campos no permitidos' };
    }

    if (partial && fields.length === 0) {
        return { error: 'Debe proporcionar al menos un campo para actualizar' };
    }

    const hasName = Object.prototype.hasOwnProperty.call(body, 'name');
    const hasPrice = Object.prototype.hasOwnProperty.call(body, 'price');
    if (!partial && (!hasName || !hasPrice)) {
        return { error: 'El nombre y el precio son obligatorios' };
    }

    const values = {};
    if (hasName) {
        if (typeof body.name !== 'string' || body.name.trim().length === 0 || body.name.trim().length > 120) {
            return { error: 'El nombre debe tener entre 1 y 120 caracteres' };
        }
        values.name = body.name.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'description')) {
        if (typeof body.description !== 'string' || body.description.length > 1000) {
            return { error: 'La descripción debe ser texto de hasta 1000 caracteres' };
        }
        values.description = body.description;
    }

    if (hasPrice) {
        if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
            return { error: 'El precio debe ser un número válido igual o mayor que cero' };
        }
        values.price = body.price;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'stock')) {
        if (typeof body.stock !== 'number' || !Number.isFinite(body.stock) || body.stock < 0) {
            return { error: 'Las existencias deben ser un número válido igual o mayor que cero' };
        }
        values.stock = body.stock;
    }

    return { values };
};

module.exports = validateProductInput;
