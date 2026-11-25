-- Tutor profile foundation.
-- Apply once to an existing educonnect_db after taking a backup.

USE educonnect_db;

ALTER TABLE tutor_profiles
    ADD COLUMN headline VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN verification_status
        ENUM('draft', 'pending', 'verified', 'rejected')
        NOT NULL DEFAULT 'draft';

-- Preserve the existing database verification flag.
-- This does not perform a new administrator review.
UPDATE tutor_profiles
SET verification_status = 'verified'
WHERE is_verified = TRUE;

CREATE TABLE tutor_offerings (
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