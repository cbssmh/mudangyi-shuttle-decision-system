const assert = require('node:assert/strict');
const test = require('node:test');

const {
    busLocationSchema,
    stationCountSchema,
    stationIdParamsSchema,
    weatherQuerySchema,
    registerTokenSchema,
    sendNotificationSchema,
    validateBody
} = require('../validators/requestValidators');

function assertSchemaAccepted(schema, input, expected) {
    const result = schema.safeParse(input);
    assert.equal(result.success, true, JSON.stringify(result.error?.issues));
    if (expected !== undefined) {
        assert.deepEqual(result.data, expected);
    }
    return result.data;
}

function assertSchemaRejected(schema, input, field) {
    const result = schema.safeParse(input);
    assert.equal(result.success, false, 'schema unexpectedly accepted invalid input');
    assert.ok(
        result.error.issues.some((issue) => issue.path.join('.') === field),
        `expected validation issue for ${field}, got ${JSON.stringify(result.error.issues)}`
    );
}

function validBusLocation(overrides = {}) {
    return {
        busId: 'Gachon-Bus-105',
        latitude: 37.4505,
        longitude: 127.1299,
        current_passengers: 18,
        is_lunch_mode: false,
        ...overrides
    };
}

function validStationCount(overrides = {}) {
    return {
        busId: 'Gachon-Bus-105',
        countChange: 3,
        is_lunch_mode: false,
        ...overrides
    };
}

test('bus location validation accepts valid input and normalizes numeric strings', () => {
    const data = assertSchemaAccepted(
        busLocationSchema,
        validBusLocation({
            latitude: '37.4505',
            longitude: '127.1299',
            current_passengers: '0',
            is_lunch_mode: true
        })
    );

    assert.equal(data.latitude, 37.4505);
    assert.equal(data.longitude, 127.1299);
    assert.equal(data.current_passengers, 0);
    assert.equal(data.is_lunch_mode, true);
});

test('bus location validation rejects invalid ID and coordinate input', () => {
    assertSchemaRejected(busLocationSchema, validBusLocation({ busId: undefined }), 'busId');
    assertSchemaRejected(busLocationSchema, validBusLocation({ busId: '12abc' }), 'busId');
    assertSchemaRejected(busLocationSchema, validBusLocation({ latitude: 91 }), 'latitude');
    assertSchemaRejected(busLocationSchema, validBusLocation({ longitude: -181 }), 'longitude');
    assertSchemaRejected(busLocationSchema, validBusLocation({ latitude: '' }), 'latitude');
    assertSchemaRejected(busLocationSchema, validBusLocation({ longitude: '127abc' }), 'longitude');
});

test('passenger count validation accepts zero and positive integers only', () => {
    assert.equal(assertSchemaAccepted(busLocationSchema, validBusLocation({ current_passengers: 0 })).current_passengers, 0);
    assert.equal(assertSchemaAccepted(busLocationSchema, validBusLocation({ current_passengers: 21 })).current_passengers, 21);
    assert.equal(assertSchemaAccepted(busLocationSchema, validBusLocation({ current_passengers: 45 })).current_passengers, 45);

    assertSchemaRejected(busLocationSchema, validBusLocation({ current_passengers: -1 }), 'current_passengers');
    assertSchemaRejected(busLocationSchema, validBusLocation({ current_passengers: 3.5 }), 'current_passengers');
    assertSchemaRejected(busLocationSchema, validBusLocation({ current_passengers: '12abc' }), 'current_passengers');
    assertSchemaRejected(busLocationSchema, validBusLocation({ current_passengers: 46 }), 'current_passengers');
});

test('station count validation accepts documented count changes and rejects malformed values', () => {
    assert.equal(assertSchemaAccepted(stationCountSchema, validStationCount({ countChange: 0 })).countChange, 0);
    assert.equal(assertSchemaAccepted(stationCountSchema, validStationCount({ countChange: 3 })).countChange, 3);
    assert.equal(assertSchemaAccepted(stationCountSchema, validStationCount({ countChange: -3 })).countChange, -3);
    assert.equal(assertSchemaAccepted(stationCountSchema, validStationCount({ countChange: 45 })).countChange, 45);
    assert.equal(assertSchemaAccepted(stationCountSchema, validStationCount({ countChange: -45 })).countChange, -45);

    assertSchemaRejected(stationCountSchema, validStationCount({ busId: '' }), 'busId');
    assertSchemaRejected(stationCountSchema, validStationCount({ countChange: 3.5 }), 'countChange');
    assertSchemaRejected(stationCountSchema, validStationCount({ countChange: '3abc' }), 'countChange');
    assertSchemaRejected(stationCountSchema, validStationCount({ countChange: 46 }), 'countChange');
    assertSchemaRejected(stationCountSchema, validStationCount({ countChange: -46 }), 'countChange');
});

test('boolean validation accepts JSON booleans and rejects ambiguous values', () => {
    assert.equal(assertSchemaAccepted(busLocationSchema, validBusLocation({ is_lunch_mode: true })).is_lunch_mode, true);
    assert.equal(assertSchemaAccepted(busLocationSchema, validBusLocation({ is_lunch_mode: false })).is_lunch_mode, false);

    assertSchemaRejected(busLocationSchema, validBusLocation({ is_lunch_mode: 'false' }), 'is_lunch_mode');
    assertSchemaRejected(busLocationSchema, validBusLocation({ is_lunch_mode: 'yes' }), 'is_lunch_mode');
    assertSchemaRejected(stationCountSchema, validStationCount({ is_lunch_mode: 1 }), 'is_lunch_mode');
});

test('route parameter validation accepts only positive station IDs', () => {
    assert.deepEqual(assertSchemaAccepted(stationIdParamsSchema, { id: '12' }), { id: 12 });

    assertSchemaRejected(stationIdParamsSchema, { id: '12abc' }, 'id');
    assertSchemaRejected(stationIdParamsSchema, { id: '0' }, 'id');
    assertSchemaRejected(stationIdParamsSchema, { id: '-1' }, 'id');
    assertSchemaRejected(stationIdParamsSchema, { id: '' }, 'id');
});

test('query/body validation rejects malformed optional inputs', () => {
    assert.deepEqual(assertSchemaAccepted(weatherQuerySchema, {}), {});
    assert.deepEqual(assertSchemaAccepted(weatherQuerySchema, { lat: '37.1', lon: '127.2' }), { lat: 37.1, lon: 127.2 });
    assertSchemaRejected(weatherQuerySchema, { lat: '' }, 'lat');
    assertSchemaRejected(weatherQuerySchema, { lon: '127abc' }, 'lon');
    assertSchemaRejected(weatherQuerySchema, { lat: 91 }, 'lat');

    assert.equal(assertSchemaAccepted(registerTokenSchema, { token: '  abc  ' }).token, 'abc');
    assertSchemaRejected(registerTokenSchema, { token: '   ' }, 'token');

    assertSchemaAccepted(sendNotificationSchema, { title: 'Notice', body: 'Last bus soon' });
    assertSchemaRejected(sendNotificationSchema, { title: '', body: 'Body' }, 'title');
    assertSchemaRejected(sendNotificationSchema, { title: 'Title', body: '' }, 'body');
});

test('route-level validation returns HTTP 400 with field details before handler runs', () => {
    const middleware = validateBody(busLocationSchema);

    const validReq = {
        body: validBusLocation({ current_passengers: 0, is_lunch_mode: false })
    };
    let nextCalled = false;

    middleware(validReq, {}, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(validReq.validatedBody.current_passengers, 0);
    assert.equal(validReq.validatedBody.is_lunch_mode, false);

    const invalidReq = {
        body: validBusLocation({ latitude: '91' })
    };
    let validationError;

    middleware(invalidReq, {}, (error) => {
        validationError = error;
    });

    assert.equal(validationError.statusCode, 400);
    assert.equal(validationError.code, 'VALIDATION_ERROR');
    assert.equal(validationError.message, 'Invalid request input.');
    assert.deepEqual(validationError.details.map((detail) => detail.field), ['latitude']);
});
