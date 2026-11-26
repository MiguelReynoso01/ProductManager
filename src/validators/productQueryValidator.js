const allowedParameters = new Set([
    'page',
    'limit',
    'name',
    'minPrice',
    'maxPrice',
    'stock',
    'minStock',
    'maxStock'
]);

const parseNumber = (value, parameter) => {
    if (
        typeof value !== 'string' ||
        !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)
    ) {
        return { error: `${parameter} debe ser un número no negativo` };
    }

    const number = Number(value);
    if (!Number.isFinite(number)) {
        return { error: `${parameter} debe ser un número válido` };
    }

    return { value: number };
};

const parseOptionalNumber = (query, parameter) => (
    query[parameter] === undefined
        ? {}
        : parseNumber(query[parameter], parameter)
);

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateProductQuery = query => {
    if (!query || typeof query !== 'object' || Array.isArray(query)) {
        return { error: 'Los parámetros de consulta no son válidos' };
    }

    if (Object.keys(query).some(parameter => !allowedParameters.has(parameter))) {
        return { error: 'La consulta contiene parámetros no permitidos' };
    }

    let page = 1;
    if (query.page !== undefined) {
        if (
            typeof query.page !== 'string' ||
            !/^[1-9]\d*$/.test(query.page) ||
            !Number.isSafeInteger(Number(query.page))
        ) {
            return { error: 'page debe ser un entero positivo' };
        }
        page = Number(query.page);
    }

    let limit = 10;
    if (query.limit !== undefined) {
        if (
            typeof query.limit !== 'string' ||
            !/^[1-9]\d*$/.test(query.limit) ||
            !Number.isSafeInteger(Number(query.limit)) ||
            Number(query.limit) > 100
        ) {
            return { error: 'limit debe ser un entero entre 1 y 100' };
        }
        limit = Number(query.limit);
    }

    if (!Number.isSafeInteger((page - 1) * limit)) {
        return { error: 'La combinación de page y limit es demasiado grande' };
    }

    const filter = {};
    if (query.name !== undefined) {
        if (
            typeof query.name !== 'string' ||
            query.name.trim().length === 0 ||
            query.name.trim().length > 100
        ) {
            return { error: 'name debe contener entre 1 y 100 caracteres' };
        }
        filter.name = {
            $regex: escapeRegex(query.name.trim()),
            $options: 'i'
        };
    }

    const minPrice = parseOptionalNumber(query, 'minPrice');
    const maxPrice = parseOptionalNumber(query, 'maxPrice');
    if (minPrice.error) {
        return { error: minPrice.error };
    }
    if (maxPrice.error) {
        return { error: maxPrice.error };
    }
    if (
        minPrice.value !== undefined &&
        maxPrice.value !== undefined &&
        minPrice.value > maxPrice.value
    ) {
        return { error: 'minPrice no puede ser mayor que maxPrice' };
    }
    if (minPrice.value !== undefined || maxPrice.value !== undefined) {
        filter.price = {};
        if (minPrice.value !== undefined) {
            filter.price.$gte = minPrice.value;
        }
        if (maxPrice.value !== undefined) {
            filter.price.$lte = maxPrice.value;
        }
    }

    const stock = parseOptionalNumber(query, 'stock');
    const minStock = parseOptionalNumber(query, 'minStock');
    const maxStock = parseOptionalNumber(query, 'maxStock');
    if (stock.error || minStock.error || maxStock.error) {
        return { error: stock.error || minStock.error || maxStock.error };
    }
    if (
        stock.value !== undefined &&
        (minStock.value !== undefined || maxStock.value !== undefined)
    ) {
        return { error: 'stock no se puede combinar con minStock o maxStock' };
    }
    if (
        minStock.value !== undefined &&
        maxStock.value !== undefined &&
        minStock.value > maxStock.value
    ) {
        return { error: 'minStock no puede ser mayor que maxStock' };
    }
    if (stock.value !== undefined) {
        filter.stock = stock.value;
    } else if (minStock.value !== undefined || maxStock.value !== undefined) {
        filter.stock = {};
        if (minStock.value !== undefined) {
            filter.stock.$gte = minStock.value;
        }
        if (maxStock.value !== undefined) {
            filter.stock.$lte = maxStock.value;
        }
    }

    return {
        values: {
            page,
            limit,
            filter
        }
    };
};

module.exports = validateProductQuery;
