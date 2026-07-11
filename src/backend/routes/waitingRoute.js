// routes/waitingRoute.js
const express = require('express');
const router = express.Router();
const waitingController = require('../controllers/waitingController');
const { stationIdParamsSchema, validateParams } = require('../validators/requestValidators');

router.get('/waiting', waitingController.getAllStatus);         // 전체 정류장 혼잡도
router.get('/waiting/:id', validateParams(stationIdParamsSchema), waitingController.getOneStatus);     // 특정 정류장 API

module.exports = router;
