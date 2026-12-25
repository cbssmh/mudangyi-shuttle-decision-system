const assert = require('node:assert/strict');
const test = require('node:test');

const app = require('../app');
const { toPublicStatus } = require('../services/busService');

async function withServer(fn) {
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    try {
        await fn(`http://127.0.0.1:${server.address().port}`);
    } finally {
        server.close();
    }
}

async function withKey(value, fn) {
    const previous = process.env.WRITE_API_KEY;
    if (value === undefined) delete process.env.WRITE_API_KEY;
    else process.env.WRITE_API_KEY = value;
    try {
        await fn();
    } finally {
        if (previous === undefined) delete process.env.WRITE_API_KEY;
        else process.env.WRITE_API_KEY = previous;
    }
}

const post = (url, headers = {}, body = '{}') => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body
});

for (const path of ['/api/bus/location', '/api/station/count']) {
    test(`${path} is closed when no key is configured`, () => withKey(undefined, () => withServer(async (base) => {
        assert.equal((await post(base + path)).status, 503);
    })));

    test(`${path} rejects a missing or wrong key and accepts the right one`, () => withKey('secret', () => withServer(async (base) => {
        assert.equal((await post(base + path)).status, 401);
        assert.equal((await post(base + path, { 'X-API-Key': 'nope' })).status, 401);
        // 인증 통과 후 빈 본문은 입력 검증에서 거절된다
        assert.equal((await post(base + path, { 'X-API-Key': 'secret' })).status, 400);
    })));
}

test('broken JSON is a client error', () => withServer(async (base) => {
    const response = await post(`${base}/api/bus/location`, {}, '{bad');
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'INVALID_JSON');
}));

test('web and app paths serve the same page', () => withServer(async (base) => {
    const web = await (await fetch(`${base}/`)).text();
    const mobile = await (await fetch(`${base}/app`)).text();
    assert.equal(web, mobile);
    assert.match(web, /last-bus-banner/);
}));

const row = (age) => ({
    bus_id: 'b', current_lat: '37.1', current_lng: '127.1', passenger_count: 3,
    is_lunch_mode: 1, last_updated: '2027-01-04T00:00:00Z', age_seconds: age
});

test('fresh bus data is exposed with a real boolean lunch mode', () => {
    const status = toPublicStatus(row(10));
    assert.equal(status.is_stale, false);
    assert.equal(status.passenger_count, 3);
    assert.equal(status.is_lunch_mode, true);
});

test('old, missing or future timestamps hide position and passenger count', () => {
    for (const age of [121, null, -3600]) {
        const status = toPublicStatus(row(age));
        assert.equal(status.is_stale, true);
        assert.equal(status.current_lat, null);
        assert.equal(status.passenger_count, null);
    }
});
