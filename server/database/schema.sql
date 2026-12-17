-- EduConnect Database Schema
-- CIS3012 Group Project - Group 03
-- Database: educonnect_db

CREATE DATABASE IF NOT EXISTS educonnect_db;
USE educonnect_db;

-- 1. Users Table
-- Stores credentials and common profile details for all roles (student, tutor, admin)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'tutor', 'admin') NOT NULL DEFAULT 'student',
    mobile VARCHAR(20) DEFAULT NULL,
    academic_level VARCHAR(50) DEFAULT NULL,
    status ENUM('active', 'pending', 'suspended') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Tutor Profiles Table
-- Holds tutor-specific details for users registering with role 'tutor'
CREATE TABLE IF NOT EXISTS tutor_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    headline VARCHAR(200) NOT NULL DEFAULT '',
    verification_status ENUM('draft', 'pending', 'verified', 'rejected')
    NOT NULL DEFAULT 'draft',
    bio TEXT DEFAULT NULL,
    hourly_rate DECIMAL(10, 2) DEFAULT 0.00,
    subjects VARCHAR(255) DEFAULT NULL,
    qualifications TEXT DEFAULT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(100)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_tutor_document_storage_key
        UNIQUE (storage_key),

    CONSTRAINT fk_tutor_document_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tutor_offerings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    academic_level VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_tutor_offering
        UNIQUE (tutor_profile_id, subject, academic_level),

    CONSTRAINT fk_tutor_offering_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tutor_verification_applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,
    status ENUM('pending', 'approved', 'rejected')
        NOT NULL DEFAULT 'pending',
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by INT NULL,
    reviewed_at TIMESTAMP NULL,
    decision_reason VARCHAR(1000) NULL,

    CONSTRAINT fk_application_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_application_reviewer
        FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT chk_application_review_state CHECK (
        (status = 'pending' AND reviewed_at IS NULL)
        OR (status <> 'pending' AND reviewed_at IS NOT NULL)
    ),

    CONSTRAINT chk_application_rejection_reason CHECK (
        status <> 'rejected' OR decision_reason IS NOT NULL
    ),

    INDEX idx_application_queue (status, submitted_at),
    INDEX idx_application_profile (tutor_profile_id, submitted_at)
) ENGINE=InnoDB;

-- 3. Token Blacklist Table
-- Records revoked JWT session tokens upon logout to prevent reuse
CREATE TABLE IF NOT EXISTS token_blacklist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 7. Tutor Availability
-- ============================================

CREATE TABLE tutor_availability (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_profile_id INT NOT NULL,
    day_of_week VARCHAR(9) NOT NULL,
    start_time TIME NOT NULL,

    CONSTRAINT uq_tutor_slot
        UNIQUE (tutor_profile_id, day_of_week, start_time),

    CONSTRAINT fk_availability_tutor_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- ============================================
-- 8. Student Bookings
-- ============================================

CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    tutor_profile_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    hourly_rate DECIMAL(10,2) NOT NULL,
    note TEXT NULL,

    status ENUM('pending', 'accepted', 'declined')
        NOT NULL DEFAULT 'pending',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    active_slot TINYINT
        GENERATED ALWAYS AS (
            IF(status IN ('pending', 'accepted'), 1, NULL)
        ) STORED,

    CONSTRAINT uq_active_booking
        UNIQUE (
            tutor_profile_id,
            session_date,
            start_time,
            active_slot
        ),

    INDEX idx_student (student_id, session_date),

    CONSTRAINT fk_booking_student
        FOREIGN KEY (student_id)
        REFERENCES users(id),

    CONSTRAINT fk_booking_tutor_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)

) ENGINE=InnoDB;