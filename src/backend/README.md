# Backend Server

This is the main backend server of the Mudangyi project.

It integrates bus status, weather, cafeteria scraping, database-backed station waiting status, and a placeholder congestion status for the client application.

---

## Overview

The backend is responsible for:

- Integrating external and internal data sources
- Processing decision-support logic
- Managing notification system (FCM)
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

> Help users make better decisions with available information

Examples:

- Weather → “Normal / Caution / Delay”
- Last bus → calculated from schedule (not real-time GPS)
- Congestion → database waiting labels and a placeholder congestion service; the AI pipeline is documented but not integrated

---

### 3. Last Bus Detection

- Generates schedule from predefined timetable
- Calculates:
  - Next bus arrival
  - Whether current time is near last bus
- Designed to be reliable even without real-time tracking

---

### 4. Notification System (FCM)

- Uses Firebase Cloud Messaging (HTTP v1)
- Stores device tokens
- Sends notifications based on conditions:
  - Last bus approaching
  - Severe weather
  - Placeholder congestion status

---

### 5. Fault-Tolerant Design

The system separates external integrations, but it is not a full production-grade fault-tolerant deployment:

- Weather API failure returns a `WEATHER_API_ERROR` response for the weather endpoint.
- Cafeteria scraping failure is represented by an `error` field for the affected cafeteria.
- Notification send failures are caught during delivery, but valid Firebase service-account configuration is required at startup.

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
```

From the repository root, initialize the local MySQL schema and sample data. The SQL files create and use the backend's default database name, `mudangyi`; if `DB_DATABASE` uses another name, update the SQL files before loading them.

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Firebase Admin SDK credentials are loaded from `config/serviceAccountKey.json`. Use `config/serviceAccountKey-example.json` as the template. The browser token test page also requires Firebase Web SDK values in `public/fcm.html` and `public/firebase-messaging-sw.js`.

---

## Run Server

```bash
npm install
node server.js
```

---

## Design Philosophy

This backend is built with the following principles:

- Prioritize reliability over accuracy  
- Design for failure tolerance  
- Keep modules independent and replaceable  
- Focus on user decision support, not automation  

---

## Limitations

- Uses simulated data for some features (bus location)  
- AI congestion inference is documented as an experimental design, not integrated into the backend runtime
- No large-scale traffic testing  
- Notification delivery rate not measured  

---

## Summary

The backend acts as the core integration layer that:

- Combines multiple data sources  
- Applies decision logic  
- Delivers simplified, actionable information to users  
