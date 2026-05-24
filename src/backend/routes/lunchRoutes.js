const express = require('express');
const router = express.Router(); 
const lunchController = require('../controllers/lunchController');
router.get('/all', lunchController.getLunch);
module.exports = router;