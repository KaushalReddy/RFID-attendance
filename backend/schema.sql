-- ============================================================
-- RFID Smart Attendance System — MySQL Schema
-- Run this once to set up your database.
-- ============================================================

-- Create and select the database
CREATE DATABASE IF NOT EXISTS attendance_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE attendance_db;

-- ─── Students Table ──────────────────────────────────────────
-- Maps RFID UIDs to student names
CREATE TABLE IF NOT EXISTS students (
  uid        VARCHAR(20)  NOT NULL,
  name       VARCHAR(100) NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Records Table ───────────────────────────────────────────
-- Stores every attendance scan
CREATE TABLE IF NOT EXISTS records (
  id        INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  uid       VARCHAR(20)   NOT NULL,
  timestamp DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_uid       (uid),
  INDEX idx_timestamp (timestamp),
  INDEX idx_uid_time  (uid, timestamp)   -- for fast duplicate checks
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Sample Data (optional, for testing) ─────────────────────
-- Register some sample student UIDs
INSERT IGNORE INTO students (uid, name) VALUES
  ('A1B2C3D4', 'Arjun Sharma'),
  ('E5F6A7B8', 'Priya Patel'),
  ('C9D0E1F2', 'Rahul Verma'),
  ('A3B4C5D6', 'Sneha Reddy'),
  ('E7F8A9B0', 'Vikram Singh');

-- ─── Verify setup ────────────────────────────────────────────
SELECT 'Schema created successfully.' AS status;
SHOW TABLES;
