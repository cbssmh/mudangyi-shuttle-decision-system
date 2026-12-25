const busService = require('../services/busService');
const { getLastBusInfo: getLastBusInfoFromService } = require('../services/lastBusService');

const updateBusLocation = async (req, res, next) => {
    const {
        busId,
        latitude,
        longitude,
        current_passengers: currentPassengers,
        is_lunch_mode: isLunchMode
    } = req.validatedBody;
    try {
        const result = await busService.handleLocationUpdate(busId, latitude, longitude, currentPassengers, isLunchMode);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

const getAllBusInfo = async (req, res, next) => {
    try {
        const statuses = await busService.getBusStatuses();
        res.status(200).json({ success: true, data: statuses });
    } catch (error) {
        return next(error);
    }
};

const getLastBusInfo = (req, res) => {
    res.status(200).json(getLastBusInfoFromService());
};

module.exports = { updateBusLocation, getAllBusInfo, getLastBusInfo };
