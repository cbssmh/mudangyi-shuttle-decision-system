# AI Module (Congestion Analysis)

This directory currently documents an experimental design for station congestion analysis using computer vision. The inference runtime is not implemented in this repository.

The planned goal is to estimate how many people are waiting at a bus stop and convert that into a simple congestion level (Low / Medium / High) to support user decision-making.

---

## Overview

The planned AI module would process video input from a station camera and estimate the number of waiting passengers.

Instead of targeting exact counts, the design focuses on **stable estimation and decision support**.

---

## Planned Pipeline

1. **Video Input**
   - CCTV or recorded station video
   - Frame sampling for efficiency

2. **ROI (Region of Interest) Filtering**
   - Only the bus waiting area would be analyzed
   - Intended to remove irrelevant background (road, passersby)

3. **Object Detection (YOLOv8n)**
   - Planned use of a pre-trained YOLOv8n model
   - Intended to detect only the `person` class

4. **Object Tracking (DeepSORT)**
   - Would assign unique IDs to detected people
   - Intended to prevent double counting across frames

5. **Counting Logic**
   - Would count only valid IDs inside ROI
   - Would filter out moving/non-waiting people

6. **Congestion Classification**
   - 0–9 → Low
   - 10–20 → Medium
   - 21+ → High

---

## Model

- Model: YOLOv8n (pre-trained)
- Planned model path for experiments: `models/yolov8n.pt`
- Dataset: COCO (person class only)

The model binary is not committed to the repository. The current repository does not include AI inference code or model-loading code.

Future improvement includes fine-tuning with station-specific data.

---

## Design Decisions

### Why YOLOv8n?
- Fast inference suitable for real-time processing
- Good performance for human detection
- Lightweight model choice for possible future deployment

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
- Real-time deployment and backend integration are not implemented

---

## Role in System

The planned AI module would work as a separate analysis component:

    Camera → AI Server → Main Server → Client

- Planned AI server returns congestion results via API
- Main server integration is not implemented; the current backend uses a placeholder congestion service

---

## Summary

This module focuses on:

- **Reliable estimation over perfect accuracy**
- **Reducing user uncertainty**
- **Supporting fast decision-making**

The design is intended to be simple, extensible, and adaptable to future real-world deployment.
