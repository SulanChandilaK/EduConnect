
-- EduConnect PR4 Database Migration
-- Adds reviews, notifications, payments, disputes,
-- commission settings, subjects and academic levels.
-- Also extends booking statuses.
--
-- Apply once to an existing educonnect_db after taking a backup.
-- Apply migrations 001-004 first.

USE educonnect_db;

-- ============================================
-- 1. Update Booking Status
-- ============================================

ALTER TABLE bookings
MODIFY COLUMN status ENUM(
    'pending',
    'accepted',
    'declined',
    'cancelled',
    'completed'
) NOT NULL DEFAULT 'pending';

-- active_slot remains unchanged:
-- only pending and accepted bookings occupy a slot.

-- ============================================
-- 2. Reviews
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
-- 3. In-app Notifications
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
-- 4. Payments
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
-- 5. Commission Settings
-- Default commission rate: 10%.
-- id = 1 represents the single global setting.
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
-- 6. Disputes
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
-- 7. Subjects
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
-- 8. Academic Levels
-- ============================================

CREATE TABLE IF NOT EXISTS academic_levels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
