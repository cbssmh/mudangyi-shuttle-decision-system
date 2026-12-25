# Mudangyi Shuttle Decision System

A small backend that helps a Gachon University student decide whether to wait for the campus shuttle (Mudangyi) or walk.
Its main rule: **when the information is old or missing, say so instead of guessing.**

This started as a team project. It was later narrowed to the parts that serve that rule.

## What it does

| Feature | Behaviour |
|---|---|
| Next departure and last-bus warning | Rule-based timetable, always evaluated in Korean time (`Asia/Seoul`) |
| Walking comparison | Shows minutes until departure next to your own walking time. It gives no recommendation |
| Live bus position and load | Shown only if reported within `BUS_STALE_SECONDS` (default 120) |
| Weather | OpenWeather data classified as normal / caution / delay, or "unknown" when unavailable |
| Write API | Requires `X-API-Key`. Disabled when no key is configured |

## Decisions

- **Time zones.** A server running in UTC used to report "service ended" at 08:42 in Korea. The timetable now converts to Korean time itself, and the database stores and compares UTC.
- **Stale data is hidden.** A passenger-count update does not refresh the location timestamp, so an old position never looks new.
- **Fail closed.** Without `WRITE_API_KEY`, nobody can change data.
- **Unknown days.** Weekends are reported as unconfirmed, not as running or closed.
- **Failure isolation.** The departure notice does not depend on weather, the database or the map library.
- **Less to break.** Push notifications (not working), cafeteria scraping and station waiting labels (no data source) were removed. They remain in Git history.

## Run

Requires Docker.

```bash
git clone https://github.com/cbssmh/mudangyi-shuttle-decision-system.git
cd mudangyi-shuttle-decision-system
cp src/backend/.env.example src/backend/.env   # optional: set the keys below
docker compose up --build
```

Open `http://localhost:65025`. The port is bound to this machine only.

If you ran an earlier version, `docker compose down -v` resets the local database (this deletes its data).

| Variable | Purpose |
|---|---|
| `WRITE_API_KEY` | Enables the write API, e.g. `openssl rand -hex 32` |
| `OPENWEATHER_API_KEY` | Enables weather |
| `SHUTTLE_UNCONFIRMED_DATES` | Holidays and vacation days, comma-separated `YYYY-MM-DD` |
| `BUS_STALE_SECONDS` | How long a bus report stays valid |

## API

| Method and path | Auth | Purpose |
|---|---|---|
| `GET /api/bus/last` | | Next and last departure |
| `GET /api/bus/info` | | Bus status; position is `null` when stale |
| `POST /api/bus/location` | key | Report position and passenger count |
| `POST /api/station/count` | key | Add or remove passengers (0 to 45, row-locked) |
| `GET /api/weather/bus-status` | | Weather classification |
| `GET /health/live`, `/health/ready` | | Process and database checks |

```bash
curl -X POST http://localhost:65025/api/bus/location \
  -H "Content-Type: application/json" -H "X-API-Key: $WRITE_API_KEY" \
  -d '{"busId":"Gachon-Bus-105","latitude":37.4509,"longitude":127.1285,"current_passengers":12,"is_lunch_mode":false}'
```

## Structure

```text
src/backend      Express API (routes -> controllers -> services -> models)
src/backend/public   Single web page, also used by the Android WebView (/app)
database         MySQL schema and seed
src/mobile       Android WebView shell
src/ai           Design notes only for camera-based crowd counting (not implemented)
```

## Test

```bash
cd src/backend
npm ci
npm test                 # unit and HTTP tests
TEST_DB=1 npm test       # also database tests; needs the schema loaded and DB_* set
```

CI runs both against MySQL 8.4, audits production dependencies and starts the Docker Compose stack.

## Limitations

- The timetable (08:30 to 17:30, every 10 minutes, no 12:00 to 13:00 service) has not been checked against an official source.
- Public holidays and vacations are not detected; list them in `SHUTTLE_UNCONFIRMED_DATES`.
- No device currently reports bus positions. The seed row is intentionally stale.
- One shared API key: no per-device keys, rotation or rate limiting. No HTTPS; this is a local setup, not a deployment.
- The Android app points to the emulator address `10.0.2.2` and has not been rebuilt or tested after these changes.
- The map depends on unpkg and OpenStreetMap.
