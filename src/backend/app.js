const express = require('express');
const path = require('path');

const busRoute = require('./routes/busRoute');
const stationRoute = require('./routes/stationRoute');
const weatherRoute = require('./routes/weatherRoutes');
const healthRoute = require('./routes/healthRoute');
const notFoundHandler = require('./middlewares/notFoundHandler');
const errorHandler = require('./middlewares/errorHandler');

const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();

app.use(express.json({ limit: '10kb' }));
app.use(express.static(PUBLIC_DIR));

// 안드로이드 WebView가 /app을 연다. 웹과 같은 화면을 쓴다.
app.get('/app', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

app.use('/api/bus', busRoute);
app.use('/api/station', stationRoute);
app.use('/api/weather', weatherRoute);
app.use('/health', healthRoute);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
