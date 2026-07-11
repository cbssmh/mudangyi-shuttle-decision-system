const assert = require('node:assert/strict');
const test = require('node:test');

const AppError = require('../errors/AppError');
const errorHandler = require('../middlewares/errorHandler');
const notFoundHandler = require('../middlewares/notFoundHandler');
const { busLocationSchema, validateBody } = require('../validators/requestValidators');
const busController = require('../controllers/busController');
const busService = require('../services/busService');

function createMockRes() {
    return {
        statusCode: undefined,
        body: undefined,
        headersSent: false,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

function handleError(err, req = {}) {
    const res = createMockRes();
    errorHandler(err, req, res, (nextErr) => {
        throw nextErr;
    });
    return res;
}

test('AppError preserves status, code, message, and details', () => {
    const details = [{ field: 'passenger_count', message: 'Invalid count.' }];
    const error = new AppError('Passenger count exceeds capacity.', 409, 'CAPACITY_EXCEEDED', details);

    assert.equal(error.message, 'Passenger count exceeds capacity.');
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, 'CAPACITY_EXCEEDED');
    assert.equal(error.details, details);
    assert.equal(error.isOperational, true);
});

test('notFoundHandler returns JSON 404 through errorHandler', () => {
    let routeError;
    notFoundHandler({ originalUrl: '/api/missing' }, {}, (err) => {
        routeError = err;
    });

    const res = handleError(routeError);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, {
        success: false,
        error: {
            code: 'ROUTE_NOT_FOUND',
            message: 'Route not found.'
        }
    });
});

test('validation errors preserve field-level details through errorHandler', () => {
    let validationError;
    const middleware = validateBody(busLocationSchema);

    middleware({
        body: {
            busId: 'Gachon-Bus-105',
            latitude: '91',
            longitude: 127.1299,
            current_passengers: 3,
            is_lunch_mode: false
        }
    }, {}, (err) => {
        validationError = err;
    });

    const res = handleError(validationError);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.equal(res.body.error.message, 'Invalid request input.');
    assert.deepEqual(res.body.error.details.map((detail) => detail.field), ['latitude']);
});

test('unexpected errors return generic 500 without internal details', () => {
    const res = handleError(new Error('SQL password leaked from /private/tmp/secret'));

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'INTERNAL_SERVER_ERROR');
    assert.equal(res.body.error.message, 'An unexpected server error occurred.');
    assert.equal(JSON.stringify(res.body).includes('SQL password'), false);
    assert.equal(JSON.stringify(res.body).includes('stack'), false);
});

test('headers-already-sent path delegates to Express next', () => {
    const original = new Error('after headers');
    let delegated;

    errorHandler(original, {}, { headersSent: true }, (err) => {
        delegated = err;
    });

    assert.equal(delegated, original);
});

test('existing controller unexpected service error flows through centralized handler', async () => {
    const originalGetBusStatuses = busService.getBusStatuses;
    busService.getBusStatuses = async () => {
        throw new Error('DB password leaked from /private/tmp/secret');
    };

    try {
        let capturedError;
        await busController.getAllBusInfo({}, createMockRes(), (err) => {
            capturedError = err;
        });

        const res = handleError(capturedError);

        assert.equal(res.statusCode, 500);
        assert.equal(res.body.error.code, 'INTERNAL_SERVER_ERROR');
        assert.equal(res.body.error.message, 'An unexpected server error occurred.');
        assert.equal(JSON.stringify(res.body).includes('DB password'), false);
        assert.equal(JSON.stringify(res.body).includes('/private/tmp'), false);
    } finally {
        busService.getBusStatuses = originalGetBusStatuses;
    }
});
