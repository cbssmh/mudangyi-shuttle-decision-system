// controllers/waitingController.js
const waitingService = require('../models/waitingModel');
const AppError = require('../errors/AppError');

exports.getAllStatus = async (req, res, next) => {
  try {
    const data = await waitingService.getAllStationsStatus();
    res.json(data);
  } catch (err) {
    next(err);
  }
};
exports.getOneStatus = async (req, res, next) => {
  try {
    const id = req.validatedParams.id;
    const data = await waitingService.getStationStatus(id);
    if (!data) return next(new AppError('Station not found.', 404, 'STATION_NOT_FOUND'));
    res.json(data);
  } catch (err) {
    next(err);
  }
};
