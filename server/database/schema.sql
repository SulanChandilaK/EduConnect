-- EduConnect Database Schema
-- CIS3012 Group Project - Group 03
-- Database: educonnect_db

CREATE DATABASE IF NOT EXISTS educonnect_db;
USE educonnect_db;

-- 1. Users Table
-- Stores credentials and common profile details for all roles (student, tutor, admin)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'tutor', 'admin') NOT NULL DEFAULT 'student',
    mobile VARCHAR(20) DEFAULT NULL,
    academic_level VARCHAR(50) DEFAULT NULL,
    status ENUM('active', 'pending', 'suspended') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Tutor Profiles Table
-- Holds tutor-specific details for users registering with role 'tutor'
CREATE TABLE IF NOT EXISTS tutor_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    bio TEXT DEFAULT NULL,
    hourly_rate DECIMAL(10, 2) DEFAULT 0.00,
    subjects VARCHAR(255) DEFAULT NULL,
    qualifications TEXT DEFAULT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Token Blacklist Table
-- Records revoked JWT session tokens upon logout to prevent reuse
CREATE TABLE IF NOT EXISTS token_blacklist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
