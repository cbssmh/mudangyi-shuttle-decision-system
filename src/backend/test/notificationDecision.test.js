const assert = require('node:assert/strict');
const test = require('node:test');

function mockModule(modulePath, exports) {
    require.cache[modulePath] = {
        id: modulePath,
        filename: modulePath,
        loaded: true,
        exports
    };
}

function loadAutoNotificationWithMocks({ lastBus, weather, congestion, tokens = ['token-1'] }) {
    const paths = {
        autoNotification: require.resolve('../services/autoNotificationService'),
        lastBus: require.resolve('../services/lastBusService'),
        weather: require.resolve('../services/weatherService'),
        congestion: require.resolve('../services/congestionService'),
        tokenModel: require.resolve('../models/tokenModel'),
        fcm: require.resolve('../services/fcmService')
    };

    const previousModules = Object.fromEntries(
        Object.entries(paths).map(([name, modulePath]) => [name, require.cache[modulePath]])
    );
    const sentNotifications = [];
    let tokenReads = 0;

    mockModule(paths.lastBus, {
        getLastBusInfo: () => lastBus
    });
    mockModule(paths.weather, {
        getBusWeatherStatus: async () => weather
    });
    mockModule(paths.congestion, {
        getCongestionStatus: async () => congestion
    });
    mockModule(paths.tokenModel, {
        getAllTokens: async () => {
            tokenReads += 1;
            return tokens;
        }
    });
    mockModule(paths.fcm, {
        getFcmState: () => ({ status: 'enabled' }),
        sendNotificationToToken: async (token, title, body) => {
            sentNotifications.push({ token, title, body });
        }
    });

    delete require.cache[paths.autoNotification];
    const service = require('../services/autoNotificationService');

    return {
        service,
        sentNotifications,
        get tokenReads() {
            return tokenReads;
        },
        restore() {
            Object.entries(paths).forEach(([name, modulePath]) => {
                const previous = previousModules[name];
                if (previous) {
                    require.cache[modulePath] = previous;
                } else {
                    delete require.cache[modulePath];
                }
            });
        }
    };
}

async function withMutedConsole(fn) {
    const originalLog = console.log;
    const originalError = console.error;
    console.log = () => {};
    console.error = () => {};

    try {
        return await fn();
    } finally {
        console.log = originalLog;
        console.error = originalError;
    }
}

test('auto notification does not send last-bus alert for a non-final bus even when it arrives soon', async () => {
    const harness = loadAutoNotificationWithMocks({
        lastBus: {
            status: 'NORMAL',
            isLastBus: false,
            minutesToNext: 5
        },
        weather: { level: '정상' },
        congestion: { level: '보통' }
    });

    try {
        await withMutedConsole(() => harness.service.checkAndSendAutoNotification());

        assert.equal(harness.tokenReads, 0);
        assert.deepEqual(harness.sentNotifications, []);
    } finally {
        harness.restore();
    }
});

test('auto notification sends a congestion alert only when congestion is crowded', async () => {
    const harness = loadAutoNotificationWithMocks({
        lastBus: {
            status: 'NORMAL',
            isLastBus: false,
            minutesToNext: 20
        },
        weather: { level: '정상' },
        congestion: { level: '혼잡' },
        tokens: ['token-1', 'token-2']
    });

    try {
        await withMutedConsole(() => harness.service.checkAndSendAutoNotification());

        assert.equal(harness.tokenReads, 1);
        assert.deepEqual(harness.sentNotifications, [
            {
                token: 'token-1',
                title: '무당이 알림 🚌',
                body: '정류장이 혼잡합니다.'
            },
            {
                token: 'token-2',
                title: '무당이 알림 🚌',
                body: '정류장이 혼잡합니다.'
            }
        ]);
    } finally {
        harness.restore();
    }
});

test('notification scheduler starts once and stops cleanly when FCM is enabled', async () => {
    const harness = loadAutoNotificationWithMocks({
        lastBus: {
            status: 'NORMAL',
            isLastBus: false,
            minutesToNext: 20
        },
        weather: { level: '정상' },
        congestion: { level: '보통' }
    });

    try {
        await withMutedConsole(async () => {
            const firstStart = harness.service.startNotificationScheduler();
            const secondStart = harness.service.startNotificationScheduler();

            assert.deepEqual(firstStart, { started: true });
            assert.deepEqual(secondStart, { started: false, reason: 'already_started' });
            assert.equal(harness.service.isNotificationSchedulerRunning(), true);

            const firstStop = harness.service.stopNotificationScheduler();
            const secondStop = harness.service.stopNotificationScheduler();

            assert.deepEqual(firstStop, { stopped: true });
            assert.deepEqual(secondStop, { stopped: false, reason: 'not_started' });
            assert.equal(harness.service.isNotificationSchedulerRunning(), false);
        });
    } finally {
        harness.service.stopNotificationScheduler();
        harness.restore();
    }
});
