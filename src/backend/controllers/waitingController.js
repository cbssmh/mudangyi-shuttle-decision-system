// controllers/waitingController.js
const waitingService = require('../models/waitingModel');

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
    if (!data) return res.status(404).send('Not Found');
    res.json(data);
  } catch (err) {
    next(err);
  }
};
