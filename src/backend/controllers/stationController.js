const stationService = require('../services/stationService');

const updatePassengerCount = async (req, res, next) => {
    const { busId, countChange, is_lunch_mode: isLunchMode } = req.validatedBody;
    try {
        const result = await stationService.handlePassengerCountUpdate(busId, countChange, isLunchMode);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = { updatePassengerCount };
