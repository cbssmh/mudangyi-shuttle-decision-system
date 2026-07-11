// controllers/lunchController.js
const lunchService = require('../services/lunchService');
const getLunch = async (req, res) => { 
    try {
        const date = req.validatedQuery.date || new Date().toISOString().slice(0, 10);
        const result = await lunchService.getAllLunchMenus(date);
        res.json({
            success: true, 
            data: {
                date: result.date,
                cafeterias: result.cafeterias
            }
        });
    } catch (error) {
        console.error('Lunch API Internal Server Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'INTERNAL_SERVER_ERROR'
        });
    }
};
module.exports = {
    getLunch
};
