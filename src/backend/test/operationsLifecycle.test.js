const assert = require('node:assert/strict');
const test = require('node:test');

const errorHandler = require('../middlewares/errorHandler');

function mockModule(modulePath, exports) {
    require.cache[modulePath] = {
        id: modulePath,
        filename: modulePath,
        loaded: true,
        exports
    };
}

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

function handleError(err) {
    const res = createMockRes();
    errorHandler(err, {}, res, (nextErr) => {
        throw nextErr;
    });
    return res;
}

function clearAppModules() {
    [
        '../app',
        '../routes/healthRoute',
        '../routes/notificationRoutes',
        '../services/fcmService',
        '../config/db'
    ].forEach((moduleName) => {
        try {
            delete require.cache[require.resolve(moduleName)];
        } catch (error) {
            // Module may not be loaded yet.
        }
    });
}

test('FCM_ENABLED=false allows app import without Firebase credentials and returns disabled response', () => {
    const originalFcmEnabled = process.env.FCM_ENABLED;
    process.env.FCM_ENABLED = 'false';
    clearAppModules();

    try {
        assert.doesNotThrow(() => require('../app'));
        const notificationRoutes = require('../routes/notificationRoutes');

        let routeError;
        notificationRoutes.ensureNotificationAvailable({}, {}, (err) => {
            routeError = err;
        });
        const res = handleError(routeError);

        assert.equal(res.statusCode, 503);
        assert.equal(res.body.success, false);
        assert.equal(res.body.error.code, 'NOTIFICATION_DISABLED');
    } finally {
        if (originalFcmEnabled === undefined) {
            delete process.env.FCM_ENABLED;
        } else {
            process.env.FCM_ENABLED = originalFcmEnabled;
        }
        clearAppModules();
    }
});

test('FCM_ENABLED=true without credentials returns unavailable response without blocking app import', () => {
    const originalFcmEnabled = process.env.FCM_ENABLED;
    process.env.FCM_ENABLED = 'true';
    clearAppModules();

    try {
        assert.doesNotThrow(() => require('../app'));
        const notificationRoutes = require('../routes/notificationRoutes');

        let routeError;
        notificationRoutes.ensureNotificationAvailable({}, {}, (err) => {
            routeError = err;
        });
        const res = handleError(routeError);

        assert.equal(res.statusCode, 503);
        assert.equal(res.body.success, false);
        assert.equal(res.body.error.code, 'NOTIFICATION_UNAVAILABLE');
        assert.equal(JSON.stringify(res.body).includes('serviceAccountKey'), false);
        assert.equal(JSON.stringify(res.body).includes('stack'), false);
    } finally {
        if (originalFcmEnabled === undefined) {
            delete process.env.FCM_ENABLED;
        } else {
            process.env.FCM_ENABLED = originalFcmEnabled;
        }
        clearAppModules();
    }
});

test('live health endpoint returns 200 without checking dependencies', () => {
    clearAppModules();
    const healthRoute = require('../routes/healthRoute');
    const res = createMockRes();

    healthRoute.liveHandler({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { status: 'ok' });
});

test('ready health endpoint returns 200 and releases DB connection on success', async () => {
    const dbPath = require.resolve('../config/db');
    const releaseCalls = { count: 0 };
    clearAppModules();

    mockModule(dbPath, {
        getPool: () => ({
            async getConnection() {
                return {
                    release() {
                        releaseCalls.count += 1;
                    }
                };
            }
        })
    });

    try {
        const healthRoute = require('../routes/healthRoute');
        const res = createMockRes();

        await healthRoute.readyHandler({}, res);

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.status, 'ready');
        assert.equal(res.body.dependencies.database, 'ready');
        assert.equal(releaseCalls.count, 1);
    } finally {
        clearAppModules();
    }
});

test('ready health endpoint returns 503 without internal details on DB failure', async () => {
    const dbPath = require.resolve('../config/db');
    clearAppModules();

    mockModule(dbPath, {
        getPool: () => ({
            async getConnection() {
                throw new Error('database password leaked from stack');
            }
        })
    });

    try {
        const healthRoute = require('../routes/healthRoute');
        const res = createMockRes();

        await healthRoute.readyHandler({}, res);

        assert.equal(res.statusCode, 503);
        assert.equal(res.body.status, 'not_ready');
        assert.equal(res.body.dependencies.database, 'unavailable');
        assert.equal(JSON.stringify(res.body).includes('password'), false);
        assert.equal(JSON.stringify(res.body).includes('stack'), false);
    } finally {
        clearAppModules();
    }
});

test('shutdown handler stops accepting repeated shutdown calls', async () => {
    const { createShutdownHandler } = require('../server');
    let closeCalls = 0;
    let poolEndCalls = 0;

    const server = {
        close(callback) {
            closeCalls += 1;
            callback();
        }
    };
    const pool = {
        async end() {
            poolEndCalls += 1;
        }
    };

    const shutdown = createShutdownHandler(server, pool);
    const first = await shutdown('SIGTERM');
    const second = await shutdown('SIGTERM');

    assert.equal(first, true);
    assert.equal(second, false);
    assert.equal(closeCalls, 1);
    assert.equal(poolEndCalls, 1);
});
