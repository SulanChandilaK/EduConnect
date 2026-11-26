-- Verification applications: one row per submission for review.
-- Apply once to an existing database after taking a backup.

USE educonnect_db;

CREATE TABLE tutor_verification_applications (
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