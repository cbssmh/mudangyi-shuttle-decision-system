const express = require('express');
const router = express.Router(); 
const lunchController = require('../controllers/lunchController');
const { dateQuerySchema, validateQuery } = require('../validators/requestValidators');
router.get('/all', validateQuery(dateQuerySchema), lunchController.getLunch);
module.exports = router;
