CREATE DATABASE IF NOT EXISTS swellr
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'swellr'@'127.0.0.1' IDENTIFIED BY 'change-me';
GRANT SELECT, INSERT, UPDATE, DELETE ON swellr.* TO 'swellr'@'127.0.0.1';
FLUSH PRIVILEGES;

USE swellr;

CREATE TABLE IF NOT EXISTS settings (
  profile_id CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  display_name VARCHAR(60) NOT NULL DEFAULT 'Maia',
  surfing_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'intermediate',
  location_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  reports_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (profile_id)
);
