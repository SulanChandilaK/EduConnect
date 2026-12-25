
-- EduConnect Database Schema
-- CIS3012 Group Project - Group 03
-- Database: educonnect_db

CREATE DATABASE IF NOT EXISTS educonnect_db;
USE educonnect_db;

-- ============================================
-- 1. Users
-- ============================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'tutor', 'admin')
        NOT NULL DEFAULT 'student',
    mobile VARCHAR(20) DEFAULT NULL,
    academic_level VARCHAR(50) DEFAULT NULL,
    status ENUM('active', 'pending', 'suspended')
        NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- 2. Tutor Profiles
-- ============================================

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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- 3. Tutor Documents
-- ============================================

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

-- ============================================
-- 4. Tutor Offerings
-- Keep subject and academic_level as text
-- for compatibility with the existing backend.
-- ============================================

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

-- ============================================
-- 5. Tutor Verification Applications
-- ============================================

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

-- ============================================
-- 6. Token Blacklist
-- ============================================

CREATE TABLE IF NOT EXISTS token_blacklist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- 7. Tutor Availability
-- ============================================

CREATE TABLE IF NOT EXISTS tutor_availability (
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

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    tutor_profile_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,

    -- Rescheduling request fields
    requested_new_date DATE NULL,
    requested_new_start_time TIME NULL,

    hourly_rate DECIMAL(10,2) NOT NULL,
    note TEXT NULL,

    status ENUM(
        'pending',
        'accepted',
        'declined',
        'cancelled',
        'completed'
    ) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    -- Only pending and accepted bookings occupy a time slot.
    -- Declined, cancelled and completed bookings release the slot.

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

-- ============================================
-- 9. Reviews
-- One review per booking.
-- ============================================

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    student_id INT NOT NULL,
    tutor_profile_id INT NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_review_rating
        CHECK (rating BETWEEN 1 AND 5),

    CONSTRAINT fk_review_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_student
        FOREIGN KEY (student_id)
        REFERENCES users(id),

    CONSTRAINT fk_review_tutor_profile
        FOREIGN KEY (tutor_profile_id)
        REFERENCES tutor_profiles(id)
) ENGINE=InnoDB;

-- ============================================
-- 10. In-app Notifications
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_user_id INT NOT NULL,
    booking_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_notification_recipient
        (recipient_user_id, is_read, created_at),

    CONSTRAINT fk_notification_recipient
        FOREIGN KEY (recipient_user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_notification_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- 11. Payments
-- Stripe reference is unique when provided.
-- ============================================

CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tutor_earning DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stripe_reference VARCHAR(255) NULL UNIQUE,
    status ENUM('pending', 'succeeded', 'failed', 'refunded')
        NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Actual successful payment timestamp
    paid_at TIMESTAMP NULL DEFAULT NULL,

    INDEX idx_payment_booking (booking_id),

    CONSTRAINT fk_payment_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id),

    CONSTRAINT chk_payment_amounts
        CHECK (
            amount >= 0
            AND commission_amount >= 0
            AND tutor_earning >= 0
        )
) ENGINE=InnoDB;

-- ============================================
-- 12. Commission Settings
-- Single configuration row: id = 1.
-- Default commission rate is 10%.
-- ============================================

CREATE TABLE IF NOT EXISTS commission_settings (
    id TINYINT UNSIGNED PRIMARY KEY,
    commission_rate DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    updated_by INT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_commission_rate
        CHECK (commission_rate >= 0 AND commission_rate <= 100),

    CONSTRAINT fk_commission_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO commission_settings (id, commission_rate)
VALUES (1, 10.00);

-- ============================================
-- 13. Disputes
-- ============================================

CREATE TABLE IF NOT EXISTS disputes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    raised_by_user_id INT NOT NULL,
    description TEXT NOT NULL,
    status ENUM('open', 'resolved') NOT NULL DEFAULT 'open',
    admin_resolution TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_dispute_booking (booking_id),
    INDEX idx_dispute_status (status, created_at),

    CONSTRAINT fk_dispute_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id),

    CONSTRAINT fk_dispute_raised_by
        FOREIGN KEY (raised_by_user_id)
        REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================
-- 14. Subjects
-- Admin-maintained subject list.
-- ============================================

CREATE TABLE IF NOT EXISTS subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- 15. Academic Levels
-- Admin-maintained academic level list.
-- ============================================

CREATE TABLE IF NOT EXISTS academic_levels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
