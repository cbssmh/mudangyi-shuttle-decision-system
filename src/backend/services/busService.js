const busModel = require('../models/busModel');

const DEFAULT_STALE_SECONDS = 120;
const CLOCK_SKEW_SECONDS = 5;

function getStaleSeconds() {
    const value = Number(process.env.BUS_STALE_SECONDS);
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_STALE_SECONDS;
}

// 오래된 위치·인원은 현재 값처럼 보이지 않도록 지운다.
function toPublicStatus(row) {
    const age = row.age_seconds;
    const isStale = age === null || age === undefined
        || Number(age) > getStaleSeconds()
        || Number(age) < -CLOCK_SKEW_SECONDS;

    return {
        bus_id: row.bus_id,
        is_stale: isStale,
        current_lat: isStale ? null : Number(row.current_lat),
        current_lng: isStale ? null : Number(row.current_lng),
        passenger_count: isStale ? null : row.passenger_count,
        is_lunch_mode: isStale ? null : Boolean(row.is_lunch_mode),
        last_updated: row.last_updated
    };
}

const handleLocationUpdate = async (busId, latitude, longitude, currentPassengers, isLunchMode) => {
    await busModel.updateBusLocationAndStatus(busId, latitude, longitude, currentPassengers, isLunchMode);

    return {
        busId,
        message: 'Bus location and status updated successfully.'
    };
};

const getBusStatuses = async () => {
    const rows = await busModel.getAllBusStatuses();
    return rows.map(toPublicStatus);
};

module.exports = { handleLocationUpdate, getBusStatuses, toPublicStatus };
