# Database migrations

Back up the development database before applying schema changes.

## Existing databases

Apply 001_tutor_profile_foundation.sql once if headline,
verification_status, and tutor_offerings do not already exist.

If execution fails partway, inspect the database before retrying.
Do not rerun the entire script blindly.

## Fresh databases

Initialize with the current database/schema.sql.
Do not also apply migration 001 because its changes are included.

## Safety

Coordinate changes to shared databases with the database owner.
Do not commit database backups, credentials, or real account data.