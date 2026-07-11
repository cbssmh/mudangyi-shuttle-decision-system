// controllers/stationController.js
const stationService = require('../services/stationService');
const AppError = require('../errors/AppError');

const updatePassengerCount = async (req, res, next) => {
    const { busId, countChange, is_lunch_mode } = req.validatedBody;
    try {
        const result = await stationService.handlePassengerCountUpdate(
            busId,
            countChange,
            is_lunch_mode
        );
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("정류장 인원 업데이트 실패:", error.message);
        if (error.message.includes("not found")) {
            return next(new AppError('Bus not found.', 404, 'BUS_NOT_FOUND'));
        }
        return next(error);
    }
};
module.exports = {
    updatePassengerCount
};
