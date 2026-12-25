> Written for the original team version. Notifications and cafeteria features described here were later removed; see the root README.

# Retrospective

This project was not about building as many features as possible,  
but about identifying **what information actually matters for user decisions**.

---

## What I Focused On

Instead of trying to perfect everything, I prioritized:

- Information that directly affects user decisions
- Features that must not mislead users
- Designing systems that remain usable even when partially broken

This led to a clear separation:

### Critical Features
- Last bus detection
- Weather-based decision support
- Notifications

### Non-Critical Features
- Cafeteria information

---

## Key Challenges

### 1. External Dependencies

- Weather API and FCM can fail anytime  
→ Isolated the integrations in service modules and identified caching/fallback behavior as future work  

---

### 2. Notification System Complexity

- Authentication, reliability, and risk of incorrect alerts  
→ Treated notifications as a **responsibility**, not just a feature  

---

### 3. Designing for Failure

Focused more on:

- *“What happens when this breaks?”*  
than  
- *“Does this work perfectly?”*

---

## Team Perspective

- Designed backend to be simple and modular  
- Enabled parallel development across UI / AI / Backend  
- Prioritized **team velocity over individual perfection**

> A good system is not one that works alone,  
> but one that allows the team to keep moving

---

## Limitations

- No real GPS / CCTV integration (simulated data)
- No user behavior analytics
- No notification preference settings

---

## What I Learned

> Good engineering is not about making perfect predictions,  
> but about helping users avoid wrong decisions

---

## If I Rebuild This

- Add user behavior tracking for smarter notifications
- Introduce configurable notification preferences
- Implement caching layer for external APIs
