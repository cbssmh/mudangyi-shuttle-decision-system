// 실제 DB 테스트. database/schema.sql을 적용한 DB가 있을 때 TEST_DB=1로 실행한다.
const assert = require('node:assert/strict');
const test = require('node:test');

const skip = process.env.TEST_DB === '1' ? false : 'set TEST_DB=1 to run';

test('database behaviour', { skip }, async (t) => {
    const { getPool } = require('../config/db');
    const busModel = require('../models/busModel');
    const busService = require('../services/busService');
    const pool = getPool();
    const id = 'IT-Test-Bus';
    const cleanup = async () => {
        await pool.query('DELETE FROM bus_status WHERE bus_id = ?', [id]);
        await pool.query('DELETE FROM bus_log WHERE bus_id = ?', [id]);
    };
    const find = async () => (await busService.getBusStatuses()).find((bus) => bus.bus_id === id);

    await cleanup();
    try {
        await t.test('a new location report is fresh', async () => {
            await busModel.updateBusLocationAndStatus(id, 37.45, 127.12, 40, false);
            assert.equal((await find()).is_stale, false);
        });

        await t.test('concurrent boarding never exceeds capacity', async () => {
            const results = await Promise.all(
                Array.from({ length: 8 }, () => busModel.updateBusStatusOnly(id, 1, false))
            );
            assert.equal(results.filter((result) => result.success !== false).length, 5);
            assert.equal((await find()).passenger_count, 45);
        });

        await t.test('a passenger update does not make an old location fresh', async () => {
            await pool.query('UPDATE bus_status SET last_updated = UTC_TIMESTAMP() - INTERVAL 1 HOUR WHERE bus_id = ?', [id]);
            await busModel.updateBusStatusOnly(id, -1, false);
            const status = await find();
            assert.equal(status.is_stale, true);
            assert.equal(status.current_lat, null);
        });
    } finally {
        await cleanup();
        await pool.end();
    }
});
