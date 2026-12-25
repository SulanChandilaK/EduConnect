
# Database migrations

Back up the development database before applying schema changes.

## Fresh databases

Initialize a fresh database using:

`server/database/schema.sql`

The current schema includes all migrations and must not be followed by running migrations 001–005.

## Existing databases

Apply migrations in numerical order, only when their changes are not already present.

### Migration 001: Tutor profile foundation

File: `001_tutor_profile_foundation.sql`

Adds tutor profile foundation fields and tutor offerings.

### Migration 002: Tutor qualification documents

File: `002_tutor_documents.sql`

Creates the tutor qualification document metadata table.

The upload API manages actual files in private storage.

### Migration 003: Tutor verification applications

File: `003_tutor_verification_applications.sql`

Creates the tutor verification applications table, including submission status, reviewer information, review timestamps, and decision reasons.

### Migration 004: Tutor availability and bookings

File: `004_tutor_availability_and_bookings.sql`

Creates tutor availability slots and student bookings.

Pending and accepted bookings occupy a tutor's time slot. Declined bookings release the slot.

### Migration 005: PR4 features

File: `005_pr4_features.sql`

Extends booking statuses with cancelled and completed.

Creates:
- Reviews (one review per booking)
- In-app notifications
- Payments and Stripe references
- Commission settings (default 10%)
- Disputes
- Subjects
- Academic levels

The existing tutor_offerings table remains text-based for compatibility.

## Safety

- Back up the development database before applying migrations.
- Apply migrations in numerical order.
- Do not blindly rerun a migration if it fails partway.
- Inspect the database before retrying a partially completed migration.
- Coordinate changes to shared databases with the database owner.
- Do not commit database backups, credentials, API keys, or real account data.


### Migration 006: Booking rescheduling and payment timestamp

File: `006_rescheduling_and_payment_timestamp.sql`

Adds two nullable columns to the bookings table:
- `requested_new_date`
- `requested_new_start_time`

These store a student's requested alternative booking date and time.

When the tutor accepts the request, the backend updates `session_date` and `start_time` and clears the requested values. When the tutor rejects the request, the backend clears the requested values without changing the original booking time.

Adds `paid_at TIMESTAMP NULL DEFAULT NULL` to the payments table to record the actual successful payment time.

The existing booking status values and active-slot unique constraint remain unchanged.
