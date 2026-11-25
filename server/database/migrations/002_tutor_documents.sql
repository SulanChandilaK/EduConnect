-- Qualification document metadata.
-- Apply once to an existing database after taking a backup.
-- Actual file contents are stored in private filesystem storage.

USE educonnect_db;

CREATE TABLE tutor_documents (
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