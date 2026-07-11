const assert = require('node:assert/strict');
const test = require('node:test');

const MAX_PASSENGERS = 45;

function createLockedPool(initialPassengerCount) {
    const state = {
        passenger_count: initialPassengerCount,
        current_lat: 37.123,
        current_lng: 127.456,
        commits: 0,
        rollbacks: 0,
        releases: 0,
        updates: [],
        logs: [],
        selectReads: []
    };

    let lockTail = Promise.resolve();

    async function acquireRowLock() {
        let releaseLock;
        const nextLock = new Promise((resolve) => {
            releaseLock = resolve;
        });
        const previousLock = lockTail;
        lockTail = lockTail.then(() => nextLock);
        await previousLock;
        return releaseLock;
    }

    class FakeConnection {
        constructor() {
            this.releaseLock = null;
        }

        async beginTransaction() {}

        async query(sql, params) {
            const normalizedSql = sql.replace(/\s+/g, ' ').trim();

            if (normalizedSql.includes('SELECT passenger_count, current_lat, current_lng FROM bus_status') && normalizedSql.includes('FOR UPDATE')) {
                this.releaseLock = await acquireRowLock();
                state.selectReads.push(state.passenger_count);

                return [[{
                    passenger_count: state.passenger_count,
                    current_lat: state.current_lat,
                    current_lng: state.current_lng
                }]];
            }

            if (normalizedSql.startsWith('UPDATE bus_status SET passenger_count = ?')) {
                state.passenger_count = params[0];
                state.updates.push({
                    passenger_count: params[0],
                    is_lunch_mode: params[1],
                    bus_id: params[2]
                });

                return [{ affectedRows: 1 }];
            }

            if (normalizedSql.startsWith('INSERT INTO bus_log')) {
                state.logs.push({
                    bus_id: params[0],
                    lat: params[1],
                    lng: params[2],
                    passenger_count: params[3],
                    is_lunch_mode: params[4]
                });

                return [{ affectedRows: 1 }];
            }

            throw new Error(`Unexpected query: ${normalizedSql}`);
        }

        async commit() {
            state.commits += 1;
            this.releaseHeldLock();
        }

        async rollback() {
            state.rollbacks += 1;
            this.releaseHeldLock();
        }

        release() {
            state.releases += 1;
            this.releaseHeldLock();
        }

        releaseHeldLock() {
            if (!this.releaseLock) return;

            const releaseLock = this.releaseLock;
            this.releaseLock = null;
            releaseLock();
        }
    }

    return {
        state,
        async getConnection() {
            return new FakeConnection();
        }
    };
}

function loadBusModelWithPool(pool) {
    const dbPath = require.resolve('../config/db');
    const modelPath = require.resolve('../models/busModel');
    const previousDbModule = require.cache[dbPath];
    const previousModelModule = require.cache[modelPath];

    require.cache[dbPath] = {
        id: dbPath,
        filename: dbPath,
        loaded: true,
        exports: {
            getPool: () => pool
        }
    };

    delete require.cache[modelPath];
    const busModel = require('../models/busModel');

    return {
        busModel,
        restore() {
            if (previousDbModule) {
                require.cache[dbPath] = previousDbModule;
            } else {
                delete require.cache[dbPath];
            }

            if (previousModelModule) {
                require.cache[modelPath] = previousModelModule;
            } else {
                delete require.cache[modelPath];
            }
        }
    };
}

async function withBusModel(pool, fn) {
    const { busModel, restore } = loadBusModelWithPool(pool);

    try {
        return await fn(busModel);
    } finally {
        restore();
    }
}

test('boarding within capacity succeeds after locking the bus row', async () => {
    const pool = createLockedPool(40);

    await withBusModel(pool, async (busModel) => {
        const result = await busModel.updateBusStatusOnly('bus-1', 5, false);

        assert.equal(result.busId, 'bus-1');
        assert.equal(result.newPassengers, MAX_PASSENGERS);
        assert.equal(result.affectedRows, 1);
    });

    assert.equal(pool.state.passenger_count, MAX_PASSENGERS);
    assert.deepEqual(pool.state.selectReads, [40]);
    assert.equal(pool.state.commits, 1);
    assert.equal(pool.state.rollbacks, 0);
    assert.equal(pool.state.updates.length, 1);
    assert.equal(pool.state.logs.length, 1);
});

test('boarding beyond capacity fails without updating passenger count', async () => {
    const pool = createLockedPool(44);

    await withBusModel(pool, async (busModel) => {
        const result = await busModel.updateBusStatusOnly('bus-1', 2, false);

        assert.equal(result.success, false);
        assert.equal(result.busId, 'bus-1');
        assert.equal(result.newPassengers, 46);
        assert.equal(result.message, 'Invalid passenger count: 46. Update blocked.');
    });

    assert.equal(pool.state.passenger_count, 44);
    assert.deepEqual(pool.state.selectReads, [44]);
    assert.equal(pool.state.commits, 0);
    assert.equal(pool.state.rollbacks, 1);
    assert.equal(pool.state.updates.length, 0);
    assert.equal(pool.state.logs.length, 0);
});

test('deboarding below zero fails without updating passenger count', async () => {
    const pool = createLockedPool(1);

    await withBusModel(pool, async (busModel) => {
        const result = await busModel.updateBusStatusOnly('bus-1', -2, false);

        assert.equal(result.success, false);
        assert.equal(result.newPassengers, -1);
        assert.equal(result.message, 'Invalid passenger count: -1. Update blocked.');
    });

    assert.equal(pool.state.passenger_count, 1);
    assert.deepEqual(pool.state.selectReads, [1]);
    assert.equal(pool.state.commits, 0);
    assert.equal(pool.state.rollbacks, 1);
    assert.equal(pool.state.updates.length, 0);
    assert.equal(pool.state.logs.length, 0);
});

test('deboarding exactly to zero succeeds after locked validation', async () => {
    const pool = createLockedPool(1);

    await withBusModel(pool, async (busModel) => {
        const result = await busModel.updateBusStatusOnly('bus-1', -1, false);

        assert.equal(result.busId, 'bus-1');
        assert.equal(result.newPassengers, 0);
        assert.equal(result.affectedRows, 1);
    });

    assert.equal(pool.state.passenger_count, 0);
    assert.deepEqual(pool.state.selectReads, [1]);
    assert.equal(pool.state.commits, 1);
    assert.equal(pool.state.rollbacks, 0);
    assert.equal(pool.state.updates.length, 1);
    assert.equal(pool.state.logs.length, 1);
});

test('two concurrent boarding updates cannot exceed capacity', async () => {
    const pool = createLockedPool(44);

    await withBusModel(pool, async (busModel) => {
        const results = await Promise.all([
            busModel.updateBusStatusOnly('bus-1', 1, false),
            busModel.updateBusStatusOnly('bus-1', 1, false)
        ]);

        const succeeded = results.filter((result) => result.success !== false);
        const failed = results.filter((result) => result.success === false);

        assert.equal(succeeded.length, 1);
        assert.equal(failed.length, 1);
        assert.equal(succeeded[0].newPassengers, MAX_PASSENGERS);
        assert.equal(failed[0].newPassengers, 46);
    });

    assert.deepEqual(pool.state.selectReads, [44, MAX_PASSENGERS]);
    assert.equal(pool.state.passenger_count, MAX_PASSENGERS);
    assert.equal(pool.state.commits, 1);
    assert.equal(pool.state.rollbacks, 1);
    assert.equal(pool.state.updates.length, 1);
    assert.equal(pool.state.logs.length, 1);
});

test('transaction rolls back when locked capacity validation fails', async () => {
    const pool = createLockedPool(MAX_PASSENGERS);

    await withBusModel(pool, async (busModel) => {
        const result = await busModel.updateBusStatusOnly('bus-1', 1, true);

        assert.equal(result.success, false);
        assert.equal(result.newPassengers, 46);
    });

    assert.equal(pool.state.passenger_count, MAX_PASSENGERS);
    assert.equal(pool.state.commits, 0);
    assert.equal(pool.state.rollbacks, 1);
    assert.equal(pool.state.releases, 1);
    assert.equal(pool.state.updates.length, 0);
    assert.equal(pool.state.logs.length, 0);
});
