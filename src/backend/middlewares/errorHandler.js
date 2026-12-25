const AppError = require('../errors/AppError');
const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    // express.json()이 던지는 클라이언트 오류는 500이 아니다.
    if (err && err.type === 'entity.parse.failed') {
        err = new AppError('Request body is not valid JSON.', 400, 'INVALID_JSON');
    } else if (err && err.type === 'entity.too.large') {
        err = new AppError('Request body is too large.', 413, 'PAYLOAD_TOO_LARGE');
    }

    const isOperational = err && err.isOperational === true;
    const statusCode = isOperational ? err.statusCode : 500;
    const errorBody = {
        code: isOperational ? err.code : 'INTERNAL_SERVER_ERROR',
        message: isOperational ? err.message : 'An unexpected server error occurred.'
    };

    if (!isOperational) {
        logger.error('request.failed', 'Unhandled request error.', {
            reason: (err && (err.code || err.message)) || 'unknown'
        });
    }

    if (isOperational && err.details) {
        errorBody.details = err.details;
    }

    return res.status(statusCode).json({
        success: false,
        error: errorBody
    });
}

module.exports = errorHandler;
