const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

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

    // 3. Validate mobile number
    if (!userMobile) {
      return res.status(400).json({
        status: 'error',
        message: 'Mobile number is required',
      });
    }

    const phoneRegex = /^\+?[0-9\s\-()]{9,20}$/;
    const phoneDigits = userMobile.replace(/\D/g, '');
    if (!phoneRegex.test(userMobile) || phoneDigits.length < 9 || phoneDigits.length > 15) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid mobile number (e.g., +94 77 123 4567 or 0771234567)',
      });
    }

    // 4. Validate password (min 8 characters)
    if (!password || password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long',
      });
    }

    // 5. Public registration supports Student and Tutor accounts only.
    if (typeof role !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: "Role must be 'student' or 'tutor'.",
      });
    }

    const normalizedRole = role.trim().toLowerCase();
    const allowedRoles = ['student', 'tutor'];

    if (!allowedRoles.includes(normalizedRole)) {
      return res.status(400).json({
        status: 'error',
        message:
          "Public registration is available to student and tutor accounts only.",
      });
    }

    // 6. Check if user already exists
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

    // 7. Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 8. Insert user record into MySQL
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

    // 9. If tutor, create an initial tutor profile entry
    if (normalizedRole === 'tutor') {
      await pool.query(
        'INSERT INTO tutor_profiles (user_id) VALUES (?)',
        [userId]
      );
    }

    const token = generateToken({ id: userId, email: normalizedEmail, role: normalizedRole });

    return res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        token,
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

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const normalizedEmail = (email || '').trim().toLowerCase();

    // 1. Validate inputs
    if (!normalizedEmail || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required',
      });
    }

    // 2. Query user by email
    const [users] = await pool.query(
      `SELECT id, full_name, email, password_hash, role, mobile, academic_level, status, created_at
       FROM users WHERE email = ?`,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    const user = users[0];

    // 3. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    // 4. Check account status
    if (user.status === 'suspended') {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is suspended. Please contact support.',
      });
    }

    // 5. Optional role check (matches frontend role tabs)
    if (role && role.toLowerCase() !== user.role.toLowerCase()) {
      return res.status(401).json({
        status: 'error',
        message: `Account found, but it is registered as a ${user.role}, not ${role.toLowerCase()}.`,
      });
    }

    // 6. If tutor, fetch linked tutor profile
    let tutorProfile = null;
    if (user.role === 'tutor') {
      const [profiles] = await pool.query(
        'SELECT id, bio, hourly_rate, subjects, qualifications, is_verified FROM tutor_profiles WHERE user_id = ?',
        [user.id]
      );
      if (profiles.length > 0) {
        tutorProfile = profiles[0];
      }
    }

    // 7. Generate JWT token
    const token = generateToken(user);

    return res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          mobile: user.mobile,
          academicLevel: user.academic_level,
          status: user.status,
          tutorProfile,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me (Authenticated Session / Profile)
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = req.user;
    let tutorProfile = null;

    if (user.role === 'tutor') {
      const [profiles] = await pool.query(
        'SELECT id, bio, hourly_rate, subjects, qualifications, is_verified FROM tutor_profiles WHERE user_id = ?',
        [user.id]
      );
      if (profiles.length > 0) {
        tutorProfile = profiles[0];
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          mobile: user.mobile,
          academicLevel: user.academic_level,
          status: user.status,
          createdAt: user.created_at,
          tutorProfile,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.body && req.body.token) {
      token = req.body.token;
    }

    if (token) {
      let expiresAt = null;
      try {
        const decoded = jwt.decode(token);
        if (decoded && decoded.exp) {
          expiresAt = new Date(decoded.exp * 1000);
        }
      } catch (e) {
        // Ignore decode failure
      }

      await pool.query(
        'INSERT IGNORE INTO token_blacklist (token, expires_at) VALUES (?, ?)',
        [token, expiresAt]
      );
    }

    return res.status(200).json({
      status: 'success',
      message: 'Logout successful',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
