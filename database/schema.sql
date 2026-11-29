-- ============================================================================
-- IoT and Machine Learning Based Intelligent Elder Care Monitoring
-- Database Schema for MySQL 8.0+
-- Compatible with local MySQL, XAMPP MySQL, AWS RDS, and SQLite (via SQLAlchemy)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `eldercare_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `eldercare_db`;

-- Drop existing tables in reverse foreign key order if resetting
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `caregiver_reports`;
DROP TABLE IF EXISTS `alerts`;
DROP TABLE IF EXISTS `ml_risk_assessments`;
DROP TABLE IF EXISTS `sensor_readings`;
DROP TABLE IF EXISTS `devices`;
DROP TABLE IF EXISTS `residents`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Users Table (Caregivers, Doctors, Administrators)
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `email` VARCHAR(120) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(100) NOT NULL,
    `role` ENUM('admin', 'caregiver', 'doctor', 'family') NOT NULL DEFAULT 'caregiver',
    `phone` VARCHAR(20) DEFAULT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 2. Elderly Residents Profile Table
-- ----------------------------------------------------------------------------
CREATE TABLE `residents` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `full_name` VARCHAR(100) NOT NULL,
    `age` INT NOT NULL,
    `gender` ENUM('Male', 'Female', 'Other') NOT NULL,
    `room_no` VARCHAR(20) NOT NULL,
    `blood_group` VARCHAR(10) DEFAULT 'O+',
    `emergency_contact_name` VARCHAR(100) NOT NULL,
    `emergency_contact_phone` VARCHAR(25) NOT NULL,
    `doctor_name` VARCHAR(100) DEFAULT 'Dr. Sarah Mitchell, MD',
    `doctor_phone` VARCHAR(25) DEFAULT '+1 (555) 234-5678',
    `medical_conditions` TEXT COMMENT 'Comma-separated or markdown list of diagnosed conditions',
    `baseline_hr` INT DEFAULT 72 COMMENT 'Resting baseline BPM',
    `baseline_spo2` FLOAT DEFAULT 97.5 COMMENT 'Baseline SpO2 %',
    `baseline_temp` FLOAT DEFAULT 36.6 COMMENT 'Baseline temp Celsius',
    `care_notes` TEXT,
    `photo_url` VARCHAR(255) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_residents_room` (`room_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 3. IoT Hardware & ESP32 Devices Table
-- ----------------------------------------------------------------------------
CREATE TABLE `devices` (
    `device_id` VARCHAR(50) PRIMARY KEY COMMENT 'Unique hardware identifier, e.g. ESP32_ELDER_01',
    `resident_id` INT DEFAULT NULL,
    `device_name` VARCHAR(100) NOT NULL,
    `status` ENUM('CONNECTED', 'STALE', 'DISCONNECTED') NOT NULL DEFAULT 'DISCONNECTED',
    `last_seen` TIMESTAMP NULL DEFAULT NULL,
    `ip_address` VARCHAR(45) DEFAULT NULL,
    `mac_address` VARCHAR(30) DEFAULT NULL,
    `wifi_rssi` INT DEFAULT NULL COMMENT 'Wi-Fi Signal Strength in dBm',
    `battery_pct` INT DEFAULT 100 COMMENT 'Estimated battery percent',
    `firmware_version` VARCHAR(20) DEFAULT 'v1.4.2-release',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE SET NULL,
    INDEX `idx_devices_status` (`status`),
    INDEX `idx_devices_last_seen` (`last_seen`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 4. Live & Historical Sensor Readings Table
-- ----------------------------------------------------------------------------
CREATE TABLE `sensor_readings` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `device_id` VARCHAR(50) NOT NULL,
    `resident_id` INT NOT NULL,
    `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- MAX30102 Vitals
    `heart_rate` FLOAT NOT NULL COMMENT 'BPM from MAX30102',
    `spo2` FLOAT NOT NULL COMMENT 'Oxygen Saturation % from MAX30102',
    -- DHT11/DHT22 Environmental / Body Temperature
    `temperature` FLOAT NOT NULL COMMENT 'Temperature in Celsius',
    -- MPU6050 Accelerometer & Gyroscope
    `accel_x` FLOAT NOT NULL DEFAULT 0.0,
    `accel_y` FLOAT NOT NULL DEFAULT 0.0,
    `accel_z` FLOAT NOT NULL DEFAULT 1.0,
    `gyro_x` FLOAT NOT NULL DEFAULT 0.0,
    `gyro_y` FLOAT NOT NULL DEFAULT 0.0,
    `gyro_z` FLOAT NOT NULL DEFAULT 0.0,
    `motion_magnitude` FLOAT NOT NULL DEFAULT 1.0 COMMENT 'sqrt(ax^2 + ay^2 + az^2) in g units',
    -- State indicators
    `posture_state` ENUM('lying', 'sitting', 'standing', 'walking', 'sudden_impact') DEFAULT 'sitting',
    `fall_detected` BOOLEAN NOT NULL DEFAULT FALSE,
    `is_simulated` BOOLEAN NOT NULL DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`device_id`) REFERENCES `devices`(`device_id`) ON DELETE CASCADE,
    INDEX `idx_sensor_resident_time` (`resident_id`, `timestamp` DESC),
    INDEX `idx_sensor_device_time` (`device_id`, `timestamp` DESC),
    INDEX `idx_sensor_fall` (`fall_detected`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 5. Machine Learning Risk Analysis Table
-- ----------------------------------------------------------------------------
CREATE TABLE `ml_risk_assessments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `anomaly_score` FLOAT NOT NULL COMMENT 'Raw Isolation Forest decision function score',
    `is_anomaly` BOOLEAN NOT NULL DEFAULT FALSE,
    `risk_score` FLOAT NOT NULL COMMENT 'Normalized Risk Index 0.0 to 100.0',
    `risk_level` ENUM('NORMAL', 'NEEDS_ATTENTION', 'HIGH_ATTENTION') NOT NULL DEFAULT 'NORMAL',
    `primary_factors` TEXT COMMENT 'Explanation of top contributing features (HR, SpO2 drop, motion spike)',
    `recommendations` TEXT COMMENT 'Caregiver actionable steps suggested',
    `model_version` VARCHAR(50) DEFAULT 'IsolationForest-v2.1',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_ml_resident_time` (`resident_id`, `timestamp` DESC),
    INDEX `idx_ml_risk_level` (`risk_level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 6. Alerts and Notifications Table
-- ----------------------------------------------------------------------------
CREATE TABLE `alerts` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `device_id` VARCHAR(50) DEFAULT NULL,
    `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `category` ENUM('NORMAL', 'NEEDS_ATTENTION', 'HIGH_ATTENTION') NOT NULL DEFAULT 'NEEDS_ATTENTION',
    `title` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `metric_values` JSON DEFAULT NULL COMMENT 'JSON snapshot of {heart_rate, spo2, temperature, motion_magnitude, posture}',
    `is_acknowledged` BOOLEAN NOT NULL DEFAULT FALSE,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `is_resolved` BOOLEAN NOT NULL DEFAULT FALSE,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `resolution_notes` TEXT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_alerts_category` (`category`),
    INDEX `idx_alerts_status` (`is_acknowledged`, `is_resolved`),
    INDEX `idx_alerts_time` (`timestamp` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 7. Reports Summary Table
-- ----------------------------------------------------------------------------
CREATE TABLE `caregiver_reports` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `report_title` VARCHAR(150) NOT NULL,
    `report_type` ENUM('DAILY', 'WEEKLY', 'MONTHLY', 'INCIDENT') NOT NULL DEFAULT 'DAILY',
    `period_start` TIMESTAMP NOT NULL,
    `period_end` TIMESTAMP NOT NULL,
    `generated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `avg_heart_rate` FLOAT DEFAULT NULL,
    `min_heart_rate` FLOAT DEFAULT NULL,
    `max_heart_rate` FLOAT DEFAULT NULL,
    `avg_spo2` FLOAT DEFAULT NULL,
    `min_spo2` FLOAT DEFAULT NULL,
    `avg_temp` FLOAT DEFAULT NULL,
    `fall_events_count` INT DEFAULT 0,
    `total_anomalies` INT DEFAULT 0,
    `overall_status` ENUM('STABLE', 'MONITOR_CLOSELY', 'CRITICAL_REVIEW') NOT NULL DEFAULT 'STABLE',
    `summary_text` TEXT NOT NULL,
    `doctor_notes` TEXT DEFAULT NULL,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_reports_resident` (`resident_id`, `generated_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 8. User-Resident Access & Authorization (Role Scoping)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_resident_access` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `resident_id` INT NOT NULL,
    `relationship_type` VARCHAR(50) NOT NULL COMMENT 'family, doctor, primary_caregiver',
    `is_approved` BOOLEAN NOT NULL DEFAULT TRUE,
    `granted_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 9. Doctor Clinical Consultation Notes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_consultation_notes` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `visit_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `diagnosis_notes` TEXT NOT NULL,
    `care_recommendations` TEXT NOT NULL,
    `medication_updates` TEXT DEFAULT NULL,
    `follow_up_date` VARCHAR(50) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`doctor_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 10. Caregiver Daily Updates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `caregiver_daily_updates` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `caregiver_id` INT DEFAULT NULL,
    `caregiver_name` VARCHAR(100) NOT NULL,
    `update_type` VARCHAR(50) NOT NULL DEFAULT 'WELLNESS',
    `title` VARCHAR(150) NOT NULL,
    `notes` TEXT NOT NULL,
    `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 11. Security & Access Audit Trail
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `access_audit_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT DEFAULT NULL,
    `username` VARCHAR(50) DEFAULT NULL,
    `action` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `target_resident_id` INT DEFAULT NULL,
    `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 12. Daily Activities Management
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `daily_activities` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `activity_name` VARCHAR(120) NOT NULL,
    `category` VARCHAR(60) DEFAULT 'Physical Exercise',
    `scheduled_time` VARCHAR(20) NOT NULL,
    `activity_date` VARCHAR(20) NOT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `reason_non_attendance` TEXT DEFAULT NULL,
    `caregiver_observations` TEXT DEFAULT NULL,
    `recorded_by_id` INT DEFAULT NULL,
    `recorded_by_name` VARCHAR(100) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 13. Medication Schedules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `medication_schedules` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `medicine_name` VARCHAR(120) NOT NULL,
    `dosage` VARCHAR(50) NOT NULL,
    `scheduled_time` VARCHAR(20) NOT NULL,
    `frequency` VARCHAR(50) DEFAULT 'Once Daily',
    `instructions` TEXT DEFAULT NULL,
    `prescribing_doctor` VARCHAR(100) DEFAULT 'Dr. William Mitchell, MD',
    `is_active` BOOLEAN DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 14. Medication Administration (with Duplicate Prevention)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `medication_administrations` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `schedule_id` INT NOT NULL,
    `resident_id` INT NOT NULL,
    `dose_date` VARCHAR(20) NOT NULL,
    `scheduled_time` VARCHAR(20) NOT NULL,
    `status` VARCHAR(20) DEFAULT 'Pending',
    `actual_time` TIMESTAMP NULL DEFAULT NULL,
    `caregiver_id` INT DEFAULT NULL,
    `caregiver_name` VARCHAR(100) DEFAULT NULL,
    `reason_missed_or_refused` TEXT DEFAULT NULL,
    `notes` TEXT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`schedule_id`) REFERENCES `medication_schedules`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 15. Social Interaction & Solitude Preferences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `social_interactions` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `log_date` VARCHAR(20) NOT NULL,
    `participated_group_activities` BOOLEAN DEFAULT FALSE,
    `talked_with_peers` BOOLEAN DEFAULT FALSE,
    `family_or_visitor_interaction` BOOLEAN DEFAULT FALSE,
    `spent_time_alone` BOOLEAN DEFAULT FALSE,
    `requested_companionship` BOOLEAN DEFAULT FALSE,
    `preferred_individual_activities` BOOLEAN DEFAULT FALSE,
    `resident_preferences` TEXT DEFAULT NULL,
    `caregiver_observations` TEXT DEFAULT NULL,
    `recorded_by_id` INT DEFAULT NULL,
    `recorded_by_name` VARCHAR(100) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 16. Daily Wellbeing Records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `daily_wellbeing_records` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `record_date` VARCHAR(20) NOT NULL,
    `mood` VARCHAR(30) DEFAULT 'Normal',
    `appetite` VARCHAR(30) DEFAULT 'Average',
    `general_wellbeing` TEXT DEFAULT NULL,
    `special_attention_required` BOOLEAN DEFAULT FALSE,
    `attention_reason` TEXT DEFAULT NULL,
    `additional_notes` TEXT DEFAULT NULL,
    `approved_for_family` BOOLEAN DEFAULT TRUE,
    `recorded_by_id` INT DEFAULT NULL,
    `recorded_by_name` VARCHAR(100) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 17. Rule-Based Wellbeing Follow-Up Notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `wellbeing_notifications` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `alert_type` VARCHAR(60) NOT NULL,
    `severity` VARCHAR(20) DEFAULT 'ATTENTION',
    `summary` VARCHAR(200) NOT NULL,
    `details` TEXT NOT NULL,
    `suggested_action` TEXT DEFAULT NULL,
    `is_reviewed` BOOLEAN DEFAULT FALSE,
    `reviewed_by` VARCHAR(100) DEFAULT NULL,
    `disclaimer` TEXT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 18. Emergency SOS Distress Alerts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emergency_sos` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `room_no` VARCHAR(20) DEFAULT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
    `severity` VARCHAR(20) DEFAULT 'CRITICAL',
    `trigger_source` VARCHAR(50) DEFAULT 'RESIDENT_SOS_BUTTON',
    `location` VARCHAR(100) DEFAULT 'Resident Suite',
    `notes` TEXT DEFAULT NULL,
    `acknowledged_by` VARCHAR(100) DEFAULT NULL,
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `resolved_by` VARCHAR(100) DEFAULT NULL,
    `resolved_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_sos_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 19. Caregiver Shift Handover Reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shift_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `outgoing_caregiver_id` INT DEFAULT NULL,
    `outgoing_caregiver_name` VARCHAR(100) NOT NULL,
    `incoming_caregiver_id` INT DEFAULT NULL,
    `incoming_caregiver_name` VARCHAR(100) DEFAULT NULL,
    `shift_date` VARCHAR(20) NOT NULL,
    `shift_type` VARCHAR(50) NOT NULL,
    `resident_id` INT DEFAULT NULL,
    `resident_name` VARCHAR(100) DEFAULT NULL,
    `pending_medications` TEXT DEFAULT NULL,
    `missed_activities` TEXT DEFAULT NULL,
    `health_observations` TEXT DEFAULT NULL,
    `emergency_incidents` TEXT DEFAULT NULL,
    `pending_tasks` TEXT DEFAULT NULL,
    `general_notes` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Submitted',
    `acknowledged_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_handover_date` (`shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 20. Doctor Appointments & Medical Checkups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `doctor_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `doctor_name` VARCHAR(100) NOT NULL,
    `doctor_specialty` VARCHAR(100) DEFAULT 'Geriatric Medicine',
    `appointment_date` VARCHAR(20) NOT NULL,
    `appointment_time` VARCHAR(20) NOT NULL,
    `reason_for_visit` VARCHAR(255) NOT NULL,
    `consultation_details` TEXT DEFAULT NULL,
    `doctor_recommendations` TEXT DEFAULT NULL,
    `status` VARCHAR(30) DEFAULT 'Scheduled',
    `created_by_user_id` INT DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE,
    INDEX `idx_appointment_date` (`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
-- 21. Family - Caregiver Two-Way Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `family_messages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `resident_id` INT NOT NULL,
    `sender_id` INT DEFAULT NULL,
    `sender_name` VARCHAR(100) NOT NULL,
    `sender_role` VARCHAR(20) NOT NULL,
    `subject` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`resident_id`) REFERENCES `residents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
