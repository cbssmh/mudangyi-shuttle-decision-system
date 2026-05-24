# AI Module (Congestion Analysis)

This module is responsible for analyzing station congestion using computer vision.

The goal is to estimate how many people are waiting at a bus stop and convert that into a simple congestion level (Low / Medium / High) to support user decision-making.

---

## Overview

The AI module processes video input from a station camera and estimates the number of waiting passengers.

Instead of providing exact counts, the system focuses on **stable estimation and decision support**.

---

## Pipeline

1. **Video Input**
   - CCTV or recorded station video
   - Frame sampling applied for efficiency

2. **ROI (Region of Interest) Filtering**
   - Only the bus waiting area is analyzed
   - Removes irrelevant background (road, passersby)

3. **Object Detection (YOLOv8n)**
   - Pre-trained YOLOv8n model used
   - Detects only `person` class

4. **Object Tracking (DeepSORT)**
   - Assigns unique IDs to detected people
   - Prevents double counting across frames

5. **Counting Logic**
   - Counts only valid IDs inside ROI
   - Filters out moving/non-waiting people

6. **Congestion Classification**
   - 0–9 → Low
   - 10–20 → Medium
   - 21+ → High

---

## Model

- Model: YOLOv8n (pre-trained)
- Runtime dependency: download or manually place the model at `models/yolov8n.pt`
- Dataset: COCO (person class only)

The model binary is intentionally not committed to the repository. This project uses a pre-trained model for inference only, without additional training.

Future improvement includes fine-tuning with station-specific data.

---

## Design Decisions

### Why YOLOv8n?
- Fast inference suitable for real-time processing
- Good performance for human detection
- Lightweight model for easy deployment

### Why ROI-based filtering?
- Prevents counting unrelated people
- Reduces noise and improves stability

### Why tracking (DeepSORT)?
- Avoids duplicate counting
- Handles occlusion and temporary disappearance

---

## Limitations

- Uses pre-trained model (not fine-tuned)
- Accuracy depends on camera angle and lighting
- Real-time deployment not fully integrated (simulation-based pipeline)

---

## Role in System

The AI module works as a separate analysis component:

    Camera → AI Server → Main Server → Client

- AI server returns congestion results via API
- Main server integrates it with other data (bus, weather, etc.)

---

## Summary

This module focuses on:

- **Reliable estimation over perfect accuracy**
- **Reducing user uncertainty**
- **Supporting fast decision-making**

It is designed to be simple, extensible, and adaptable to real-world deployment.
