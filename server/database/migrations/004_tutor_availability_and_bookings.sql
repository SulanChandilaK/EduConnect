
-- PR3: Tutor availability and student bookings
-- Apply once to an existing educonnect_db after taking a backup.

USE educonnect_db;

-- 1. Tutor Availability Table
-- Stores the weekly one-hour teaching slots selected by tutors.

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


-- 2. Bookings Table
-- Stores student booking requests and their current status.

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

    -- Pending and accepted bookings occupy the time slot.
    -- Declined bookings have NULL, allowing another booking.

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
