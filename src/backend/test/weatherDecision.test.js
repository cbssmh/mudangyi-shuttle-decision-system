const assert = require('node:assert/strict');
const test = require('node:test');
const axios = require('axios');

const { getBusWeatherStatus } = require('../services/weatherService');

const baseWeatherData = {
    main: { temp: 22 },
    weather: [{ description: '맑음' }],
    wind: { speed: 0 },
    visibility: 10000
};

async function withMockedWeatherResponse(weatherData, fn) {
    const originalGet = axios.get;
    const originalApiKey = process.env.OPENWEATHER_API_KEY;
    const calls = [];

    process.env.OPENWEATHER_API_KEY = 'test-weather-key';
    axios.get = async (url) => {
        calls.push(url);
        return { data: weatherData };
    };

    try {
        return await fn(calls);
    } finally {
        axios.get = originalGet;
        if (originalApiKey === undefined) {
            delete process.env.OPENWEATHER_API_KEY;
        } else {
            process.env.OPENWEATHER_API_KEY = originalApiKey;
        }
    }
}

async function getStatusFor(overrides) {
    const data = {
        ...baseWeatherData,
        ...overrides
    };

    return await withMockedWeatherResponse(data, () => getBusWeatherStatus(37.45, 127.13));
}

test('weather decision stays normal below caution thresholds and defaults missing rain/snow to zero', async () => {
    const result = await getStatusFor({
        rain: undefined,
        snow: undefined,
        wind: { speed: 9.9 },
        visibility: 1000
    });

    assert.equal(result.level, '정상');
    assert.equal(result.reasonCode, 'WEATHER_NORMAL');
    assert.equal(typeof result.evaluatedAt, 'string');
    assert.equal(result.reason, '기상 상태 양호, 정상 운행 중입니다.');
    assert.deepEqual(result.detail, {
        rain1h: 0,
        snow1h: 0,
        wind: 9.9,
        visibility: 1000
    });
});

test('weather decision switches to caution at caution threshold boundaries', async () => {
    const cases = [
        { name: 'rain', overrides: { rain: { '1h': 1 } } },
        { name: 'snow', overrides: { snow: { '1h': 1 } } },
        { name: 'wind', overrides: { wind: { speed: 10 } } },
        { name: 'visibility', overrides: { visibility: 999 } }
    ];

    for (const { name, overrides } of cases) {
        const result = await getStatusFor(overrides);
        assert.equal(result.level, '주의', `${name} should trigger caution`);
        assert.equal(typeof result.reasonCode, 'string');
        assert.equal(typeof result.evaluatedAt, 'string');
    }
});

test('weather decision switches to delay at severe threshold boundaries', async () => {
    const cases = [
        { name: 'rain', overrides: { rain: { '1h': 10 } } },
        { name: 'snow', overrides: { snow: { '1h': 5 } } },
        { name: 'wind', overrides: { wind: { speed: 15 } } },
        { name: 'visibility', overrides: { visibility: 199 } },
        { name: 'zero visibility', overrides: { visibility: 0 } }
    ];

    for (const { name, overrides } of cases) {
        const result = await getStatusFor(overrides);
        assert.equal(result.level, '지연', `${name} should trigger delay`);
        assert.equal(typeof result.reasonCode, 'string');
    }
});

test('weather response includes sourceUpdatedAt only when OpenWeather dt is valid', async () => {
    const resultWithSourceTime = await getStatusFor({ dt: 1767225600 });
    assert.equal(resultWithSourceTime.sourceUpdatedAt, '2026-01-01T00:00:00.000Z');

    const resultWithoutSourceTime = await getStatusFor({ dt: undefined });
    assert.equal(Object.hasOwn(resultWithoutSourceTime, 'sourceUpdatedAt'), false);
});

test('weather service uses campus default coordinates when query coordinates are omitted', async () => {
    await withMockedWeatherResponse(baseWeatherData, async (calls) => {
        const result = await getBusWeatherStatus();

        assert.equal(result.level, '정상');
        assert.equal(calls.length, 1);
        assert.match(calls[0], /lat=37\.4505/);
        assert.match(calls[0], /lon=127\.1299/);
        assert.match(calls[0], /appid=test-weather-key/);
    });
});
