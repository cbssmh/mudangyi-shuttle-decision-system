// controllers/weatherController.js
const weatherService = require('../services/weatherService');
exports.getBusStatus = async (req, res) => {
  try {
    const { lat, lon } = req.validatedQuery; 

    const result = await weatherService.getBusWeatherStatus(
      lat,
      lon
    );

    res.json(result);

  } catch (err) {
    console.error('[Weather API Error]:', err.message);
    res.status(500).json({
      error: "WEATHER_API_ERROR",
      detail: err.message,
      updatedAt: new Date().toISOString()
    });
  }
};
