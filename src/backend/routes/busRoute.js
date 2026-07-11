// routes/busRoute.js
const express = require('express');
const busController = require('../controllers/busController');
const router = express.Router();
router.post('/location', busController.updateBusLocation);
router.get('/info', busController.getAllBusInfo);
router.get('/last', busController.getLastBusInfo);

module.exports = router;
