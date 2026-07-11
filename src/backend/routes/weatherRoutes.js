// routes/weatherRoutes.js
const express = require('express');
const router = express.Router();
const weatherController = require('../controllers/weatherController'); 
const { validateQuery, weatherQuerySchema } = require('../validators/requestValidators');
router.get('/bus-status', validateQuery(weatherQuerySchema), weatherController.getBusStatus);
module.exports = router;
