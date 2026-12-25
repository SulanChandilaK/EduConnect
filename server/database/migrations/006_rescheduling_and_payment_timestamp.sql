
-- EduConnect Migration 006
-- Adds booking rescheduling request fields and actual payment timestamp.
-- Apply once to an existing educonnect_db after taking a backup.
-- Run after migrations 001-005.

USE educonnect_db;

-- 1. Add rescheduling request fields to bookings.
-- These remain NULL until a student requests a new date and time.

ALTER TABLE bookings
    ADD COLUMN requested_new_date DATE NULL,
    ADD COLUMN requested_new_start_time TIME NULL;

-- 2. Add actual successful payment timestamp.
-- This remains NULL until payment is confirmed as successful.

ALTER TABLE payments
    ADD COLUMN paid_at TIMESTAMP NULL DEFAULT NULL;
