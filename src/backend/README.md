# Backend Server

This is the main backend server of the Mudangyi project.

It is a rule-based shuttle operation status and decision-support backend. It integrates bus status, weather, cafeteria scraping, database-backed station waiting status, and a placeholder congestion status for the client application.

---

## Overview

The backend is responsible for:

- Integrating external and internal data sources
- Processing decision-support logic
- Managing an optional notification system (FCM)
- Providing REST APIs to mobile/web clients

---

## Architecture

The main API flows follow a modular structure:

```
controllers → services → models
```

- **controllers**: Handle HTTP requests  
- **services**: Contain business logic  
- **models**: Database access and transaction logic  

Some simple read and notification endpoints are implemented directly in route/controller modules.

---

## Key Features

### 1. External Data Integration

- Weather API (OpenWeather)
- Cafeteria data (web scraping)

Weather and cafeteria responses are transformed before being returned to clients. External failures are surfaced as endpoint errors or per-cafeteria error fields, depending on the feature.

---

### 2. Decision Support Logic

The system does not aim to provide perfect predictions, but rather:

> Provide operational status guidance from available information

Examples:

- Weather → “Normal / Caution / Delay”
- Last bus → calculated from schedule, not live GPS
- Congestion → database waiting labels and a placeholder congestion service; the AI pipeline is documented but not integrated

---

### 3. Last Bus Detection

- Generates schedule from predefined timetable
- Calculates:
  - Next bus arrival
  - Whether current time is near last bus
- Designed to be reliable even without live GPS tracking

---

### 4. Notification System (FCM)

- Uses Firebase Cloud Messaging (HTTP v1)
- Stores device tokens
- Sends notifications based on conditions:
  - Last bus approaching
  - Severe weather
  - Placeholder congestion status
- Disabled by default with `FCM_ENABLED=false`; missing credentials do not block core server startup

---

### 5. Failure-Aware Design

The system separates external integrations, but it is not a production-grade high-availability deployment:

- Weather API failure returns a `WEATHER_API_ERROR` response for the weather endpoint.
- Cafeteria scraping failure is represented by an `error` field for the affected cafeteria.
- `FCM_ENABLED=false` returns `NOTIFICATION_DISABLED` for notification endpoints.
- `FCM_ENABLED=true` with missing or invalid credentials returns `NOTIFICATION_UNAVAILABLE`; sensitive initialization details are not exposed in API responses.

---

## Operations

- `GET /health/live` returns 200 when the process can serve HTTP.
- `GET /health/ready` checks MySQL connectivity and returns 503 when DB connection fails.
- Firebase and OpenWeather are not readiness dependencies.
- On `SIGINT` or `SIGTERM`, the server stops the notification scheduler, closes the HTTP server, and ends the MySQL pool.
- Logs use a small JSON format for server startup, database readiness, scheduler lifecycle, notification disabled/unavailable state, notification send failures, and graceful shutdown.

---

## Project Structure

```
backend/
├─ config/              # DB & environment config
├─ controllers/         # Request handling
├─ models/              # Data models
├─ routes/              # API routes
├─ services/            # Core logic
├─ test/                # Focused API contract tests
├─ views/               # EJS templates
├─ app.js               # Express app setup
└─ server.js            # Server entry point
```

---

## Key Services

- `weatherService.js` → weather data processing  
- `lunchService.js` → cafeteria scraping & parsing  
- `lastBusService.js` → schedule-based bus logic  
- `fcmService.js` → push notification handling  
- `autoNotificationService.js` → periodic condition check  
- `congestionService.js` → placeholder congestion status for notification checks

---

## Environment Variables

Create a `.env` file:

```env
PORT=65025
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_DATABASE=mudangyi
DB_PORT=3306
OPENWEATHER_API_KEY=YOUR_API_KEY
FCM_ENABLED=false
```

From the repository root, initialize the local MySQL schema and sample data. The SQL files create and use the backend's default database name, `mudangyi`; if `DB_DATABASE` uses another name, update the SQL files before loading them.

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Firebase is disabled by default. To enable FCM, set `FCM_ENABLED=true` and provide a real `config/serviceAccountKey.json`. Use `config/serviceAccountKey-example.json` only as a template. The browser token test page also requires Firebase Web SDK values in `public/fcm.html` and `public/firebase-messaging-sw.js`.

---

## Run Server

```bash
npm install
node server.js
```

Health checks:

```bash
curl http://localhost:65025/health/live
curl http://localhost:65025/health/ready
```

CI runs `npm ci` and `npm test` in `src/backend` on push and pull request.

---

## Design Philosophy

This backend is built with the following principles:

- Prioritize reliability over accuracy  
- Design for partial failure isolation
- Keep modules independent and replaceable  
- Focus on user decision support, not automation  

---

## Limitations

- Uses simulated data for some features (bus location)  
- AI congestion inference is documented as an experimental design, not integrated into the backend runtime
- Station waiting labels are stored status values unless another data source updates the database
- Notification cooldown is in-memory, resets on restart, and is not duplicate-safe across multiple instances
- Docker Compose demonstrates local reproducibility, not production readiness
- No large-scale traffic testing  
- Notification delivery rate not measured  

---

## Summary

The backend acts as the core integration layer that:

- Combines multiple data sources  
- Applies decision logic  
- Delivers simplified, actionable information to users  
