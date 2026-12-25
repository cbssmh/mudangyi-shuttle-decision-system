const express = require('express');
const busController = require('../controllers/busController');
const requireApiKey = require('../middlewares/requireApiKey');
const { busLocationSchema, validateBody } = require('../validators/requestValidators');

const router = express.Router();

router.post('/location', requireApiKey, validateBody(busLocationSchema), busController.updateBusLocation);
router.get('/info', busController.getAllBusInfo);
router.get('/last', busController.getLastBusInfo);

module.exports = router;
