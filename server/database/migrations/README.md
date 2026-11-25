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

## Migration 002: Tutor qualification documents

For an existing database, apply 002_tutor_documents.sql once,
after migration 001.

Fresh databases initialized using the current schema.sql already
include this table and must not also run migration 002.

This migration stores document metadata only.
The upload API manages actual files in private storage.