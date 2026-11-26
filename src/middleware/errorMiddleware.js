const errorMiddleware = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    let statusCode = Number.isInteger(error.statusCode)
        ? error.statusCode
        : Number.isInteger(error.status)
            ? error.status
            : 500;
    let message = statusCode < 500 && error.message
        ? error.message
        : 'Error interno del servidor';
    let details;

    if (error.type === 'entity.parse.failed') {
        statusCode = 400;
        message = 'El cuerpo de la solicitud contiene JSON inválido';
    } else if (error.type === 'entity.too.large') {
        statusCode = 413;
        message = 'El cuerpo de la solicitud es demasiado grande';
    } else if (error.name === 'ValidationError') {
        statusCode = 400;
        message = 'Los datos enviados no son válidos';
        details = Object.values(error.errors).map(({ path, message: detail }) => ({
            field: path,
            message: detail
        }));
    } else if (error.name === 'CastError') {
        statusCode = 400;
        message = 'El identificador o valor enviado no es válido';
    } else if (error.code === 11000) {
        statusCode = 409;
        message = 'Ya existe un registro con esos datos';
    }

    if (statusCode < 400 || statusCode > 599) {
        statusCode = 500;
        message = 'Error interno del servidor';
    }

    if (statusCode >= 500) {
        console.error(error);
    }

    const response = { message };
    if (details) {
        response.details = details;
    }

    res.status(statusCode).json(response);
};

module.exports = errorMiddleware;
