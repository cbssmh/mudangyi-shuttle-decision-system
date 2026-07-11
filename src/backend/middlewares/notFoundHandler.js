const AppError = require('../errors/AppError');

function notFoundHandler(req, res, next) {
    next(new AppError('Route not found.', 404, 'ROUTE_NOT_FOUND'));
}

module.exports = notFoundHandler;
