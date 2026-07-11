// controllers/stationController.js
const stationService = require('../services/stationService');
const updatePassengerCount = async (req, res) => {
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
        const statusCode = error.message.includes("not found") ? 404 : 500;
        res.status(statusCode).json({ success: false, error: error.message });
    }
};
module.exports = {
    updatePassengerCount
};
