-- Minimal deterministic seed data for local development and portfolio review.
-- Safe to rerun: all inserts use stable primary keys and ON DUPLICATE KEY UPDATE.

USE mudangyi;

SET NAMES utf8mb4;

INSERT INTO bus_status (
  bus_id,
  current_lat,
  current_lng,
  passenger_count,
  is_lunch_mode,
  last_updated
) VALUES (
  'Gachon-Bus-105',
  37.4509830,
  127.1274640,
  12,
  0,
  '2026-01-01 08:30:00'
) ON DUPLICATE KEY UPDATE
  current_lat = VALUES(current_lat),
  current_lng = VALUES(current_lng),
  passenger_count = VALUES(passenger_count),
  is_lunch_mode = VALUES(is_lunch_mode),
  last_updated = VALUES(last_updated);

INSERT INTO bus_log (
  id,
  bus_id,
  lat,
  lng,
  passenger_count,
  is_lunch_mode,
  created_at
) VALUES (
  1,
  'Gachon-Bus-105',
  37.4509830,
  127.1274640,
  12,
  0,
  '2026-01-01 08:30:00'
) ON DUPLICATE KEY UPDATE
  bus_id = VALUES(bus_id),
  lat = VALUES(lat),
  lng = VALUES(lng),
  passenger_count = VALUES(passenger_count),
  is_lunch_mode = VALUES(is_lunch_mode),
  created_at = VALUES(created_at);
