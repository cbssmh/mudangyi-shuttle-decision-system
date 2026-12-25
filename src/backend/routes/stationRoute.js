const express = require('express');
const stationController = require('../controllers/stationController');
const requireApiKey = require('../middlewares/requireApiKey');
const { stationCountSchema, validateBody } = require('../validators/requestValidators');

const router = express.Router();

router.post('/count', requireApiKey, validateBody(stationCountSchema), stationController.updatePassengerCount);

module.exports = router;
