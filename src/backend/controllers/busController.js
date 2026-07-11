// controllers/busController.js
const busService = require('../services/busService');
const { getLastBusInfo: getLastBusInfoFromService } = require('../services/lastBusService');
const updateBusLocation = async (req, res) => {
    const { 
        busId, 
        latitude, 
        longitude, 
        current_passengers: currentPassengers,
        is_lunch_mode: isLunchMode
    } = req.body;
    if (!busId || latitude == null || longitude == null || currentPassengers == null || isLunchMode == null) {

        return res.status(400).json({ error: "Missing required fields: busId, latitude, longitude, current_passengers, is_lunch_mode." });
    }
    try {
        const result = await busService.handleLocationUpdate(
            busId,
            parseFloat(latitude),
            parseFloat(longitude),
            parseInt(currentPassengers), 
            isLunchMode                  
        );
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("버스 위치 업데이트 실패:", error.message);
        const statusCode = error.message.startsWith("Invalid passenger count") ? 400 : 500;
        res.status(statusCode).json({ success: false, error: error.message });
    }
};

const getAllBusInfo = async (req, res) => {
    try {
        const statuses = await busService.getBusStatuses();
        res.status(200).json({ success: true, data: statuses });
    } catch (error) {
        console.error("모든 버스 정보 조회 실패:", error.message);
        res.status(500).json({ success: false, error: "Failed to retrieve bus statuses."});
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
