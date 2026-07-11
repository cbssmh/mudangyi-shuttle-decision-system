-- Reproducible MySQL schema for the current Mudangyi backend implementation.
-- The Node.js config defaults DB_DATABASE to "mudangyi" when it is not set.

CREATE DATABASE IF NOT EXISTS mudangyi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mudangyi;

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS bus_status (
  bus_id VARCHAR(64) NOT NULL,
  current_lat DECIMAL(10,7) NOT NULL,
  current_lng DECIMAL(10,7) NOT NULL,
  -- The application enforces 0..45 passenger capacity in validators and the row-locked station transaction.
  passenger_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  -- Stored as 0/1 because mysql2 receives JavaScript booleans as SQL-compatible tinyints.
  is_lunch_mode TINYINT(1) NOT NULL DEFAULT 0,
  last_updated DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (bus_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bus_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  bus_id VARCHAR(64) NOT NULL,
  lat DECIMAL(10,7) NOT NULL,
  lng DECIMAL(10,7) NOT NULL,
  -- Mirrors the passenger value written by the application at the time of the log entry.
  passenger_count TINYINT UNSIGNED NOT NULL,
  is_lunch_mode TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
  -- No FK to bus_status: the current first-time location transaction inserts bus_log before upserting bus_status.
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS station (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS station_waiting_status (
  station_id INT UNSIGNED NOT NULL,
  waiting_count INT UNSIGNED NOT NULL DEFAULT 0,
  -- Views currently understand Korean labels such as '양호', '보통', '혼잡';
  -- one mobile-oriented view also accepts low/medium/high. The app does not centralize this as an enum.
  level_label VARCHAR(20) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (station_id),
  CONSTRAINT fk_station_waiting_status_station
    FOREIGN KEY (station_id)
    REFERENCES station (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fcm_tokens (
  -- FCM registration tokens are treated as opaque ASCII identifiers and must be unique for ON DUPLICATE KEY UPDATE.
  token VARCHAR(512) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  device_info TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
