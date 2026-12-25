# Backend

See the [root README](../../README.md) for setup, API and limitations.

| Path | Responsibility |
|---|---|
| `services/lastBusService.js` | Timetable rules in Korean time |
| `services/busService.js` | Hides stale bus data |
| `models/busModel.js` | Transactions and row locking |
| `middlewares/requireApiKey.js` | Write protection |
| `public/js/status.js` | Departure and weather panel, no external library |
| `public/js/map.js` | Map and bus markers |
