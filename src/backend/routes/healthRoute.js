const express = require('express');
const { getPool } = require('../config/db');

const router = express.Router();

function liveHandler(req, res) {
    res.status(200).json({
        status: 'ok'
    });
}

async function readyHandler(req, res) {
    let conn;

    try {
        conn = await getPool().getConnection();
        if (conn.ping) await conn.ping();
        res.status(200).json({
            status: 'ready',
            dependencies: {
                database: 'ready'
            }
        });
    } catch (error) {
        res.status(503).json({
            status: 'not_ready',
            dependencies: {
                database: 'unavailable'
            }
        });
    } finally {
        if (conn) {
            conn.release();
        }
    }
}

router.get('/live', liveHandler);
router.get('/ready', readyHandler);

router.liveHandler = liveHandler;
router.readyHandler = readyHandler;

module.exports = router;
