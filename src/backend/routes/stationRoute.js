// routes/stationRoute.js

const express = require('express');
const stationController = require('../controllers/stationController');
const waitingModel = require('../models/waitingModel');
const {
  stationCountSchema,
  stationIdParamsSchema,
  validateBody,
  validateParams
} = require('../validators/requestValidators');
const AppError = require('../errors/AppError');

const router = express.Router();
// POST /api/station/count: 정류장에서의 인원 계수 및 점심 모드 상태를 갱신
router.post('/count', validateBody(stationCountSchema), stationController.updatePassengerCount);

// [2] 웹페이지에서 "모든 정류장 혼잡도" 조회용
// GET /api/station/status
router.get('/status', async (req, res, next) => {
  try {
    const rows = await waitingModel.getAllStationsStatus();
    console.log('[DEBUG] /api/station/status =>', rows);       // 🔥 일단 콘솔로도 찍어보자
    res.json(rows);
  } catch (err) {
    console.error('getAllStationsStatus error:', err);
    return next(err);
  }
});

// [3] 특정 정류장만 조회하고 싶을 때 (예: /api/station/status/1)
router.get('/status/:id', validateParams(stationIdParamsSchema), async (req, res, next) => {
  try {
    const stationId = req.validatedParams.id;
    const row = await waitingModel.getStationStatus(stationId);
    console.log('[DEBUG] /api/station/status/:id =>', row);
    if (!row) {
      return next(new AppError('Station not found.', 404, 'STATION_NOT_FOUND'));
    }
    res.json(row);
  } catch (err) {
    console.error('getStationStatus error:', err);
    return next(err);
  }
});

module.exports = router;   
