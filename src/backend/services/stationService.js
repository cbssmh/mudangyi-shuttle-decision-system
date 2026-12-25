const busModel = require('../models/busModel');
const AppError = require('../errors/AppError');

const handlePassengerCountUpdate = async (busId, countChange, isLunchMode) => {
    let result;

    try {
        result = await busModel.updateBusStatusOnly(busId, countChange, isLunchMode);
    } catch (error) {
        if (error.message === 'Bus not found') {
            throw new AppError('Bus not found.', 404, 'BUS_NOT_FOUND');
        }
        throw error;
    }

    if (result.success === false) {
        throw new AppError('Passenger count must be between 0 and 45.', 409, 'CAPACITY_EXCEEDED');
    }

    return {
        busId,
        new_passengers: result.newPassengers,
        count_change: countChange,
        is_lunch_mode: isLunchMode,
        message: 'Passenger count and status updated successfully.'
    };
};

module.exports = { handlePassengerCountUpdate };
