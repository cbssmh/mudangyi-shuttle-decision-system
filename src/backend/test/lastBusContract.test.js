const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { getLastBusInfo } = require('../services/lastBusService');

function withMockedNow(hour, minute, fn) {
    const RealDate = Date;
    const fixedTime = new RealDate(2026, 0, 1, hour, minute, 0);

    class MockDate extends RealDate {
        constructor(...args) {
            if (args.length === 0) {
                return new RealDate(fixedTime);
            }
            return new RealDate(...args);
        }

        static now() {
            return fixedTime.getTime();
        }
    }

    MockDate.UTC = RealDate.UTC;
    MockDate.parse = RealDate.parse;
    global.Date = MockDate;

    try {
        return fn();
    } finally {
        global.Date = RealDate;
    }
}

test('GET /api/bus/last is registered on the bus router', () => {
    const routePath = path.join(__dirname, '..', 'routes', 'busRoute.js');
    const routeSource = fs.readFileSync(routePath, 'utf8');

    assert.match(
        routeSource,
        /router\.get\(\s*['"]\/last['"]\s*,\s*busController\.getLastBusInfo\s*\)/
    );
});

test('/app waiting-status caller uses fields returned by /api/waiting', () => {
    const viewPath = path.join(__dirname, '..', 'views', 'indexApp.ejs');
    const viewSource = fs.readFileSync(viewPath, 'utf8');

    assert.match(viewSource, /fetch\(['"]\/api\/waiting['"]\)/);
    assert.match(viewSource, /st\.name/);
    assert.match(viewSource, /st\.level_label/);
    assert.doesNotMatch(viewSource, /st\.station_name/);
    assert.doesNotMatch(viewSource, /st\.congestion_level/);
});

test('GET /api/station/status returns the full model result array', () => {
    const routePath = path.join(__dirname, '..', 'routes', 'stationRoute.js');
    const routeSource = fs.readFileSync(routePath, 'utf8');

    assert.match(routeSource, /router\.get\(\s*['"]\/status['"]/);
    assert.match(routeSource, /const rows = await waitingModel\.getAllStationsStatus\(\)/);
    assert.doesNotMatch(routeSource, /const \[rows\] = await waitingModel\.getAllStationsStatus\(\)/);
});

test('last-bus response contains fields consumed by index.ejs', () => {
    const busInfo = withMockedNow(17, 25, () => getLastBusInfo());

    assert.equal(busInfo.status, 'LAST_BUS');
    assert.equal(busInfo.isLastBus, true);
    assert.equal(busInfo.minutesToNext, 5);
    assert.equal(busInfo.nextBusTime, '17:30');
    assert.equal(busInfo.lastBusTime, '17:30');
    assert.equal(typeof busInfo.serverTime, 'string');
    assert.equal(busInfo.reasonCode, 'FINAL_BUS');
    assert.equal(typeof busInfo.evaluatedAt, 'string');
});

test('last-bus decision reports the first bus before service starts', () => {
    const busInfo = withMockedNow(8, 0, () => getLastBusInfo());

    assert.equal(busInfo.status, 'BEFORE_FIRST');
    assert.equal(busInfo.isLastBus, false);
    assert.equal(busInfo.minutesToNext, 30);
    assert.equal(busInfo.nextBusTime, '08:30');
    assert.equal(busInfo.lastBusTime, '17:30');
    assert.equal(busInfo.reasonCode, 'BEFORE_FIRST_BUS');
    assert.equal(typeof busInfo.evaluatedAt, 'string');
});

test('last-bus decision reports normal service before a non-final bus', () => {
    const busInfo = withMockedNow(8, 35, () => getLastBusInfo());

    assert.equal(busInfo.status, 'NORMAL');
    assert.equal(busInfo.isLastBus, false);
    assert.equal(busInfo.minutesToNext, 5);
    assert.equal(busInfo.nextBusTime, '08:40');
    assert.equal(busInfo.reasonCode, 'REGULAR_SERVICE');
});

test('last-bus decision skips the lunch timetable gap', () => {
    const busInfo = withMockedNow(12, 5, () => getLastBusInfo());

    assert.equal(busInfo.status, 'NORMAL');
    assert.equal(busInfo.isLastBus, false);
    assert.equal(busInfo.minutesToNext, 55);
    assert.equal(busInfo.nextBusTime, '13:00');
});

test('last-bus decision treats exact final departure time as last bus', () => {
    const busInfo = withMockedNow(17, 30, () => getLastBusInfo());

    assert.equal(busInfo.status, 'LAST_BUS');
    assert.equal(busInfo.isLastBus, true);
    assert.equal(busInfo.minutesToNext, 0);
    assert.equal(busInfo.nextBusTime, '17:30');
});

test('last-bus response exposes unavailable next-bus fields after service ends', () => {
    const busInfo = withMockedNow(18, 0, () => getLastBusInfo());

    assert.equal(busInfo.status, 'AFTER_LAST');
    assert.equal(busInfo.isLastBus, false);
    assert.equal(busInfo.minutesToNext, null);
    assert.equal(busInfo.nextBusTime, null);
    assert.equal(busInfo.lastBusTime, '17:30');
    assert.equal(typeof busInfo.serverTime, 'string');
    assert.equal(busInfo.reasonCode, 'SERVICE_ENDED');
    assert.equal(typeof busInfo.evaluatedAt, 'string');
});
