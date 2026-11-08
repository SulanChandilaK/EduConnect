const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, fullName, email, password, role = 'student', mobile, phone, academicLevel } = req.body;
    const userName = (name || fullName || '').trim();
    const userMobile = (mobile || phone || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();

    // 1. Validate full name
    if (!userName) {
      return res.status(400).json({
        status: 'error',
        message: 'Full name is required',
      });
    }

    // 2. Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        status: 'error',
        message: 'A valid email address is required',
      });
    }

    // 3. Validate password (min 8 characters)
    if (!password || password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long',
      });
    }

    // 4. Validate role
    const normalizedRole = role.toLowerCase();
    const allowedRoles = ['student', 'tutor', 'admin'];
    if (!allowedRoles.includes(normalizedRole)) {
      return res.status(400).json({
        status: 'error',
        message: "Role must be 'student', 'tutor', or 'admin'",
      });
    }

    // 5. Check if user already exists
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists',
      });
    }

    // 6. Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 7. Insert user record into MySQL
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, mobile, academic_level)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userName,
        normalizedEmail,
        passwordHash,
        normalizedRole,
        userMobile || null,
        academicLevel || null,
      ]
    );

    const userId = result.insertId;

    // 8. If tutor, create an initial tutor profile entry
    if (normalizedRole === 'tutor') {
      await pool.query(
        'INSERT INTO tutor_profiles (user_id) VALUES (?)',
        [userId]
      );
    }

    // 9. Return success response
    return res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: {
          id: userId,
          fullName: userName,
          email: normalizedEmail,
          role: normalizedRole,
          mobile: userMobile || null,
          academicLevel: academicLevel || null,
          status: 'active',
        },
      },
    });
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        status: 'error',
        message: 'Database connection failed. Ensure your MySQL server is running in MySQL Workbench.',
      });
    }
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      return res.status(500).json({
        status: 'error',
        message: 'Database authentication failed. Check DB_USER and DB_PASSWORD in your .env file.',
      });
    }
    if (error.code === 'ER_BAD_DB_ERROR') {
      return res.status(500).json({
        status: 'error',
        message: "Database 'educonnect_db' does not exist. Please run schema.sql in MySQL Workbench.",
      });
    }
    next(error);
  }
});

module.exports = router;
