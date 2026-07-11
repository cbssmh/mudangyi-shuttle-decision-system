// controllers/weatherController.js
const weatherService = require('../services/weatherService');
const AppError = require('../errors/AppError');

exports.getBusStatus = async (req, res, next) => {
  try {
    const { lat, lon } = req.validatedQuery; 

    const result = await weatherService.getBusWeatherStatus(
      lat,
      lon
    );

    res.json(result);

  } catch (err) {
    console.error('[Weather API Error]:', err.message);
    return next(new AppError(
      'Weather service is unavailable.',
      502,
      'WEATHER_API_ERROR',
      [{ field: 'weather', message: 'Unable to retrieve weather status.' }]
    ));
  }
};
