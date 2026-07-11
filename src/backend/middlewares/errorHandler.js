function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    const isOperational = err && err.isOperational === true;
    const statusCode = isOperational ? err.statusCode : 500;
    const errorBody = {
        code: isOperational ? err.code : 'INTERNAL_SERVER_ERROR',
        message: isOperational ? err.message : 'An unexpected server error occurred.'
    };

    if (isOperational && err.details) {
        errorBody.details = err.details;
    }

    return res.status(statusCode).json({
        success: false,
        error: errorBody
    });
}

module.exports = errorHandler;
