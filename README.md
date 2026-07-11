# Mudangyi Shuttle Decision System

Mudangyi is a backend-oriented decision-support system for campus shuttle operations. The project integrates shuttle status, station waiting/congestion status, weather conditions, cafeteria context, and push notification workflows so that users can make better movement decisions under incomplete real-world information.

The system is intentionally framed as an operational recommendation service, not simply a shuttle display app. Its main engineering focus is translating fragmented signals into simple decision states such as whether service is normal, whether weather conditions require caution, whether the next bus is the last available bus, and what station waiting/congestion state is currently reported.

## Project Overview

The repository contains three cooperating areas:

- `src/backend`: Express-based backend API, business rules, MySQL persistence, notification orchestration, and server-rendered views.
- `src/mobile`: Android WebView client that exposes the backend UI through a mobile shell.
- `src/ai`: Experimental AI module design documentation for congestion analysis using person detection and tracking.

At a system level, the backend acts as the integration and decision layer. It normalizes external data, applies rule-based operational logic, persists changing shuttle state, and exposes concise results to mobile or web clients.

## Demo

### Dashboard

![Mudangyi dashboard](docs/images/dashboard.png)

### Mobile View

![Mudangyi mobile view](docs/images/mobile-view.png)

## Operational Problem Being Explored

Campus shuttle usage is affected by multiple uncertain and fast-changing conditions:

- The next available bus may be near the end of service.
- Passenger load and waiting demand can change by station.
- Weather can make shuttle operation slower or less reliable.
- External non-critical context, such as cafeteria schedules, may affect movement timing.
- Users need actionable guidance, not raw feeds from unrelated systems.

The project explores how a backend service can reduce decision uncertainty by combining operational signals and returning conservative, easy-to-interpret states. The goal is not perfect prediction. The goal is to help users avoid poor timing decisions when the available information is partial.

## Key Features

- Shuttle state ingestion for bus location, passenger count, and lunch-mode status.
- Transactional persistence of current bus status and historical bus logs.
- Station waiting status APIs for all stations or a single station.
- Schedule-based last-bus detection without requiring live GPS.
- Weather-based operation classification using OpenWeather data.
- Cafeteria menu aggregation through web scraping.
- Firebase Cloud Messaging token registration and notification delivery when Firebase credentials are configured.
- Periodic auto-notification checks for last-bus and severe-weather conditions, plus a placeholder congestion check.
- Experimental AI congestion module design using YOLOv8n, ROI filtering, tracking, and congestion classification; the inference runtime is not implemented in this repository.
- Android WebView client for mobile access while keeping backend logic centralized.

## System Architecture

```text
Mobile/Web Client
      |
      v
Express Routes
      |
      v
Controllers
      |
      v
Services  --------------------> External APIs
      |                          - OpenWeather
      |                          - Gachon cafeteria pages
      |                          - Firebase Cloud Messaging
      |
      v
Models
      |
      v
MySQL / MariaDB
```

The backend follows a layered structure:

- Routes define API boundaries.
- Controllers and route handlers perform basic request handling and map HTTP responses.
- Services contain most operational decision logic.
- Models isolate database access and transaction behavior.
- External integrations are kept behind service modules.

The repository also separates backend, mobile, and AI responsibilities so each area can evolve independently.

## Backend Architecture

The backend is implemented with Node.js and Express. The main bus, weather, lunch, and station update flows use a controller-service-model pattern. Some simple read and notification endpoints are implemented directly in route/controller modules.

### Request Layer

Routes under `src/backend/routes` expose focused API groups:

- `busRoute.js`: bus location, status, and last-bus APIs.
- `stationRoute.js`: station passenger count updates and station status reads.
- `waitingRoute.js`: waiting-status read APIs.
- `weatherRoutes.js`: weather-derived shuttle operation status.
- `lunchRoutes.js`: cafeteria menu aggregation.
- `notificationRoutes.js`: FCM token registration and notification sending.

### Service Layer

Services under `src/backend/services` hold the system's operational logic:

- `busService.js` validates shuttle passenger counts before persistence.
- `stationService.js` handles station passenger count changes; `busModel.js` validates those changes inside the row-locked update transaction.
- `lastBusService.js` generates an operating timetable and determines next-bus and last-bus state.
- `weatherService.js` converts raw weather data into operational levels.
- `lunchService.js` scrapes and normalizes cafeteria data.
- `autoNotificationService.js` periodically evaluates whether notifications should be sent.
- `fcmService.js` encapsulates Firebase HTTP v1 message delivery.
- `congestionService.js` currently provides a simplified congestion status placeholder for the notification workflow.

### Persistence Layer

Models under `src/backend/models` use `mysql2/promise` and a shared connection pool:

- `busModel.js` stores bus status updates and bus movement history in a transaction.
- `waitingModel.js` reads station waiting state with station metadata.
- `tokenModel.js` stores and retrieves FCM device tokens.

The bus update path uses explicit transactions so the current status table and historical log table remain consistent.

## Recommendation / Decision Workflow

The system reduces raw inputs into operational states that are easier for clients to consume.

```text
Operational inputs
  - Bus location and passenger count
  - Station waiting count
  - Shuttle timetable
  - Weather data
  - Station waiting status and placeholder congestion signal
  - Registered FCM tokens

Decision services
  - Validate capacity inside the station passenger-count transaction and reject impossible states
  - Determine next shuttle and last-bus urgency
  - Classify weather as normal, caution, or delay
  - Read station waiting/congestion labels and evaluate placeholder congestion status for notifications
  - Apply notification cooldown and duplicate-prevention rules

Outputs
  - REST API responses for mobile/web clients
  - Server-rendered dashboard views
  - Push notifications for time-sensitive conditions when FCM is configured
```

Example decision rules:

- Station passenger-count updates are validated inside a row-locked transaction, and counts are blocked when they fall below `0` or exceed the configured bus capacity of `45`.
- Shuttle timetable is generated from operating rules: `08:30` to `17:30`, every `10` minutes, excluding `12:00` to `13:00`.
- Last-bus notifications are sent only when the next bus is actually the final bus and it is within the configured urgency window.
- Weather is classified into normal, caution, or delay using rain, snow, wind, and visibility thresholds.
- Notifications use in-memory state and cooldown checks to reduce duplicate alerts.

## Tech Stack

### Backend

- Node.js
- Express 5
- MySQL / MariaDB
- `mysql2/promise`
- Axios
- Cheerio
- Google Auth Library
- Firebase Cloud Messaging HTTP v1
- EJS server-rendered views

### Mobile

- Android
- Java
- Kotlin/Gradle project configuration
- WebView-based client shell

### AI / Congestion Analysis

- Experimental YOLOv8n-based design documentation
- ROI-based person detection design
- DeepSORT-style tracking concept
- Planned congestion classification: low, medium, high
- No deployed AI inference API or committed model binary

## API Examples

### Update Bus Location and Load

```http
POST /api/bus/location
Content-Type: application/json

{
  "busId": "bus-1",
  "latitude": 37.4505,
  "longitude": 127.1299,
  "current_passengers": 18,
  "is_lunch_mode": false
}
```

Example response:

```json
{
  "success": true,
  "data": {
    "busId": "bus-1",
    "message": "Bus location and status updated successfully."
  }
}
```

### Read All Bus Statuses

```http
GET /api/bus/info
```

### Read Last-Bus Schedule Status

```http
GET /api/bus/last
```

Example response shape:

```json
{
  "status": "LAST_BUS",
  "isLastBus": true,
  "minutesToNext": 5,
  "nextBusTime": "17:30",
  "lastBusTime": "17:30",
  "serverTime": "2026-05-24T08:25:00.000Z"
}
```

### Update Passenger Count from Station Event

```http
POST /api/station/count
Content-Type: application/json

{
  "busId": "bus-1",
  "countChange": 3,
  "is_lunch_mode": false
}
```

### Read Station Waiting Status

```http
GET /api/waiting
GET /api/waiting/1
GET /api/station/status
GET /api/station/status/1
```

### Read Weather-Based Shuttle Status

```http
GET /api/weather/bus-status?lat=37.4505&lon=127.1299
```

Example response shape:

```json
{
  "level": "정상",
  "reason": "기상 상태 양호, 정상 운행 중입니다.",
  "temp": 18.2,
  "weatherDesc": "맑음",
  "detail": {
    "rain1h": 0,
    "snow1h": 0,
    "wind": 2.3,
    "visibility": 10000
  },
  "updatedAt": "2026-05-24T00:00:00.000Z"
}
```

### Read Cafeteria Menus

```http
GET /api/lunch/all
GET /api/lunch/all?date=2026-05-24
```

### Register FCM Token

```http
POST /api/register-token
Content-Type: application/json

{
  "token": "fcm-device-token",
  "deviceInfo": "Android WebView"
}
```

### Send Manual Notification

```http
POST /api/send-notification
Content-Type: application/json

{
  "title": "Service notice",
  "body": "Last bus is approaching."
}
```

## Project Structure

```text
.
├── .dockerignore
├── Dockerfile
├── README.md
├── compose.yaml
├── database
│   ├── schema.sql
│   └── seed.sql
├── docs
│   ├── retrospective.md
│   └── troubleshooting.md
└── src
    ├── ai
    │   └── README.md
    ├── backend
    │   ├── app.js
    │   ├── server.js
    │   ├── config
    │   │   ├── db.js
    │   │   └── serviceAccountKey-example.json
    │   ├── controllers
    │   ├── errors
    │   ├── middlewares
    │   ├── models
    │   ├── public
    │   ├── routes
    │   ├── services
    │   ├── test
    │   ├── validators
    │   └── views
    └── mobile
        └── mudangE
            └── app
```

## Testing

```bash
cd src/backend
npm test
```

The backend test suite currently has 35 passing tests. The tests protect API contracts, request validation, centralized error handling, last-bus decision boundaries, weather thresholds, notification decision rules, and the transaction-safe passenger capacity invariant.

## Engineering Decisions

### Backend as the Decision Boundary

The mobile client is intentionally thin. It loads the backend-provided interface through WebView, while the backend owns data integration, validation, business rules, and notification orchestration. This keeps operational logic in one place and avoids duplicating decision rules across clients.

### Rule-Based Logic Over Unverified Prediction

The project favors conservative rules over speculative prediction. Last-bus detection is schedule-based, weather status is threshold-based, and station waiting status is exposed through coarse labels from the database. The backend congestion service used by notifications is currently a placeholder. This approach is easier to reason about, test, and explain when the system does not have full real-time telemetry.

### Transactional Status and History Updates

Bus location updates write both the latest status and a historical log inside a database transaction. This prevents the system from showing a current state that is not reflected in operational history.

### Critical and Non-Critical Feature Separation

The system treats shuttle state, last-bus logic, weather status, and notifications as operationally important. Cafeteria scraping is useful context but not critical; the current lunch API returns per-cafeteria error fields when scraping fails. This distinction informs fallback behavior without claiming full production-grade fault tolerance.

### Modular External Integrations

OpenWeather, cafeteria scraping, and Firebase are isolated behind service modules. That makes the system easier to adapt if an API changes, a crawler breaks, or the notification provider needs to be replaced.

## Challenges and Retrospective Insights

- External APIs are operational dependencies, not implementation details. Weather and FCM failures need to be isolated so they do not cascade into the rest of the service.
- Web scraping is inherently fragile. The cafeteria integration should remain non-critical and return explicit failure states when source markup changes.
- Notification systems carry product risk. A wrong or duplicate notification can be more harmful than no notification, so cooldowns and state checks are part of the backend responsibility.
- Schedule-based logic is less precise than live GPS, but it can be more reliable than presenting uncertain real-time predictions as facts.
- The current architecture supports team parallelism: backend, mobile, and AI work can proceed independently through clear integration boundaries.

## Future Improvements

- Add versioned schema migrations if the database schema evolves beyond the current reproducible SQL baseline.
- Add selected DB-backed integration tests for the Docker/MySQL path.
- Move notification state from process memory to persistent storage or Redis for multi-instance deployment.
- Add caching for OpenWeather and cafeteria scraping to reduce latency and external dependency pressure.
- Add structured logging and operational metrics for notification delivery, API failures, and decision outcomes.
- Replace the placeholder congestion service with a deployed AI inference API.
- Add user notification preferences and subscription categories.
- Introduce API response contracts with OpenAPI documentation.
- Add environment-specific configuration for local, staging, and production deployments.

## Setup Instructions

### Prerequisites

- Docker with Docker Compose for the containerized setup
- Node.js and MySQL or MariaDB for manual setup
- OpenWeather API key for live weather status
- Firebase service account JSON for real FCM delivery
- Android Studio if running the mobile client

### Backend Setup

Docker Compose is the quickest local setup because it starts MySQL, initializes `database/schema.sql`, loads `database/seed.sql`, and starts the backend.

```bash
git clone <repository-url>
cd mudangyi-shuttle-decision-system-main
cp src/backend/.env.example src/backend/.env
docker compose up --build
```

Stop the local containers:

```bash
docker compose down
```

The Docker Compose path has been verified for local reproducibility with MySQL 8.4, first-volume schema initialization, seed loading, backend database connection, and successful responses from `/api/bus/info`, `/api/bus/last`, and `/api/station/status`. This is a local development setup, not a production deployment.

Manual Node/MySQL setup:

```bash
cd src/backend
npm install
```

Create a local environment file from the example:

```bash
cp .env.example .env
```

Then update `.env` with local database and API credentials:

```env
PORT=65025
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_DATABASE=mudangyi
DB_PORT=3306
OPENWEATHER_API_KEY=your_openweather_api_key
```

Initialize the local MySQL schema and sample data. The SQL files create and use the backend's default database name, `mudangyi`; if you set `DB_DATABASE` to a different value, update the database name in the SQL files before loading them.

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

For FCM, the current startup path requires `config/serviceAccountKey.json` to exist because notification routes import the FCM service. The example file is enough to satisfy local startup, but real Firebase credentials are required for successful FCM delivery:

```bash
cp config/serviceAccountKey-example.json config/serviceAccountKey.json
```

The browser token test page also contains Firebase Web SDK placeholders in `public/fcm.html` and `public/firebase-messaging-sw.js`; replace those values before using web push token registration.

Run the backend:

```bash
node server.js
```

By default, the server listens on port `65025` and binds to `0.0.0.0`.

### Mobile Setup

Open `src/mobile/mudangE` in Android Studio and run the Android app. The current WebView entry point is configured in `MainActivity.java` and points to:

```text
http://10.0.2.2:65025/app
```

For device testing or deployment, update that URL to the reachable backend address.

### AI Module

The AI module documentation is in `src/ai/README.md`. The YOLOv8n binary and inference implementation are not committed to this repository. The current repository documents the intended congestion-analysis pipeline, while the backend uses a simplified congestion service placeholder for integration with notifications.
