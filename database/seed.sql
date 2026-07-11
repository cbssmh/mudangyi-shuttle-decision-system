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

INSERT INTO station (id, name) VALUES
  (1, '반도체대학'),
  (2, '교육대학원'),
  (3, '운동장입구'),
  (4, 'IT대학(도착)'),
  (5, 'IT대학(출발)'),
  (6, '무당이삼거리'),
  (7, '중앙도서관'),
  (8, '예술대학'),
  (9, '글로벌센터')
ON DUPLICATE KEY UPDATE
  name = VALUES(name);

INSERT INTO station_waiting_status (
  station_id,
  waiting_count,
  level_label,
  updated_at
) VALUES
  (1, 4, '양호', '2026-01-01 08:30:00'),
  (2, 7, '보통', '2026-01-01 08:30:00'),
  (3, 15, '혼잡', '2026-01-01 08:30:00'),
  (4, 6, '보통', '2026-01-01 08:30:00'),
  (5, 3, '양호', '2026-01-01 08:30:00'),
  (6, 10, '보통', '2026-01-01 08:30:00'),
  (7, 8, '보통', '2026-01-01 08:30:00'),
  (8, 2, '양호', '2026-01-01 08:30:00'),
  (9, 5, '양호', '2026-01-01 08:30:00')
ON DUPLICATE KEY UPDATE
  waiting_count = VALUES(waiting_count),
  level_label = VALUES(level_label),
  updated_at = VALUES(updated_at);

-- fcm_tokens is intentionally not seeded: registration tokens are device-specific credentials.
