    # Backend Server

This is the main backend server of the Mudangyi project.

It integrates multiple data sources (bus, weather, cafeteria, congestion) and provides a unified API for the client application.

---

## Overview

The backend is responsible for:

- Integrating external and internal data sources
- Processing decision-support logic
- Managing notification system (FCM)
- Providing REST APIs to mobile/web clients

---

## Architecture

The server follows a modular structure:

```
controllers → services → models
```

- **controllers**: Handle HTTP requests  
- **services**: Contain business logic  
- **models**: Data structure and storage logic  

---

## Key Features

### 1. External Data Integration

- Weather API (OpenWeather)
- Cafeteria data (web scraping)

All external data is processed and normalized before being returned to clients.

---

### 2. Decision Support Logic

The system does not aim to provide perfect predictions, but rather:

> Help users make better decisions with available information

Examples:

- Weather → “Normal / Caution / Delay”
- Last bus → calculated from schedule (not real-time GPS)
- Congestion → AI-based estimation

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
  - Weather changes (optional)
  - Congestion (optional)

---

### 5. Fault-Tolerant Design

The system is designed to handle partial failures:

- Weather API failure → service still works
- Cafeteria scraping failure → returns `MENU_NOT_FOUND`
- Notification failure → does not block core features

---

## Project Structure

```
backend/
├─ config/              # DB & environment config
├─ controllers/         # Request handling
├─ models/              # Data models
├─ routes/              # API routes
├─ services/            # Core logic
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

---

## Environment Variables

Create a `.env` file:

```env
PORT=65025
OPENWEATHER_API_KEY=YOUR_API_KEY
```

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
- No large-scale traffic testing  
- Notification delivery rate not measured  

---

## Summary

The backend acts as the core integration layer that:

- Combines multiple data sources  
- Applies decision logic  
- Delivers simplified, actionable information to users  
