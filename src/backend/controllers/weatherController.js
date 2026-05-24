// controllers/weatherController.js
const weatherService = require('../services/weatherService');
exports.getBusStatus = async (req, res) => {
  try {
    const { lat, lon } = req.query; 

    const result = await weatherService.getBusWeatherStatus(
      lat ? Number(lat) : undefined,
      lon ? Number(lon) : undefined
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