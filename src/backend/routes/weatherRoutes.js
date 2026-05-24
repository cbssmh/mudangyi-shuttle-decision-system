// routes/weatherRoutes.js
const express = require('express');
const router = express.Router();
const weatherController = require('../controllers/weatherController'); 
router.get('/bus-status', weatherController.getBusStatus);
module.exports = router;