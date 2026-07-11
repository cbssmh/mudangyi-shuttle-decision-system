// controllers/busController.js
const busService = require('../services/busService');
const { getLastBusInfo: getLastBusInfoFromService } = require('../services/lastBusService');
const AppError = require('../errors/AppError');

const updateBusLocation = async (req, res, next) => {
    const { 
        busId, 
        latitude, 
        longitude, 
        current_passengers: currentPassengers,
        is_lunch_mode: isLunchMode
    } = req.validatedBody;
    try {
        const result = await busService.handleLocationUpdate(
            busId,
            latitude,
            longitude,
            currentPassengers,
            isLunchMode                  
        );
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("버스 위치 업데이트 실패:", error.message);
        if (error.message.startsWith("Invalid passenger count")) {
            return next(new AppError('Passenger count must be between 0 and 45.', 400, 'INVALID_PASSENGER_COUNT'));
        }
        return next(error);
    }
};

const getAllBusInfo = async (req, res, next) => {
    try {
        const statuses = await busService.getBusStatuses();
        res.status(200).json({ success: true, data: statuses });
    } catch (error) {
        console.error("모든 버스 정보 조회 실패:", error.message);
        return next(error);
    }
};

const getLastBusInfo = (req, res) => {
    const busInfo = getLastBusInfoFromService();
    res.status(200).json(busInfo);
};

module.exports = {
    updateBusLocation,
    getAllBusInfo,
    getLastBusInfo
};
