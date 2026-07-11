// controllers/lunchController.js
const lunchService = require('../services/lunchService');
const getLunch = async (req, res, next) => { 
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
        return next(error);
    }
};
module.exports = {
    getLunch
};
