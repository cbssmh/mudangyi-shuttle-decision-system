# Troubleshooting

This document summarizes real-world engineering issues encountered during development  
and the design decisions made to handle them.

---

## 1. External API Dependency (OpenWeather)

**Problem**
- Weather data depends on external API
- Rate limits possible under high traffic
- API failure impacts decision logic

**Current Handling**
- Weather failures return a route-level weather error response
- Future extension:
  - shared API key
  - caching layer (e.g., Redis)

**Key Insight**
> External dependencies should be isolated and failure-tolerant

---

## 2. Cafeteria Crawling Instability

**Problem**
- HTML structure changes can break scraping
- Data may become unavailable

**Current Handling**
- Returns an empty menu list with an `error` field for the affected cafeteria
- Classified as **non-critical feature**

**Key Insight**
> Not all features require the same reliability level

---

## 3. Last Bus Logic Limitations

**Problem**
- No real-time GPS tracking
- Schedule may differ from actual operation

**Solution**
- Based on official timetable
- Focus on **guidance**, not prediction
- Conservative decision logic

**Key Insight**
> Providing uncertain predictions is worse than providing clear constraints

---

## 4. Push Notification System (FCM)

**Problem**
- Token lifecycle management (expiration, duplication)
- Reliability of message delivery

**Solution**
- Used Firebase Cloud Messaging (HTTP v1)
- Stored only device tokens
- Decoupled:
  - token storage
  - notification logic

**Key Insight**
> Decoupling enables easy scaling and replacement

---

## 5. Partial Failure Handling

**Problem**
- External failures can cascade into full system failure

**Current Handling**
- Modular architecture separates external integrations
- Weather API failures are returned from the weather endpoint
- Cafeteria scraping failures are represented per cafeteria
- Notification send failures are caught during delivery, but Firebase credentials are required when the server loads notification routes

**Key Insight**
> Systems should degrade gracefully, not fail completely

---

## Limitations

- No real GPS integration (simulated data)
- No large-scale traffic testing
- Notification delivery rate not measured

---

## Takeaway

> This system prioritizes **reliable decision support** over perfect accuracy  
> and is designed to **fail gracefully under real-world constraints**
