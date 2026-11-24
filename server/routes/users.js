const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.patch('/me', authenticate, async (req, res, next) => {
  try {
    if (!['student', 'tutor'].includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'This operation is available to students and tutors only.',
      });
    }

    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        status: 'error',
        message: 'Provide a JSON object containing profile changes.',
      });
    }

    const allowedFields =
      req.user.role === 'student'
        ? ['fullName', 'mobile', 'academicLevel']
        : ['fullName', 'mobile'];

    const fields = Object.keys(body);
    const unsupportedFields = fields.filter(
      (field) => !allowedFields.includes(field)
    );

    if (unsupportedFields.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'The request contains unsupported profile fields.',
      });
    }

    if (fields.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Provide at least one profile field to update.',
      });
    }

    const changes = [];
    const values = [];

    if (Object.hasOwn(body, 'fullName')) {
      if (
        typeof body.fullName !== 'string' ||
        !body.fullName.trim() ||
        body.fullName.trim().length > 150
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Full name must contain between 1 and 150 characters.',
        });
      }

      changes.push('full_name = ?');
      values.push(body.fullName.trim());
    }

    if (Object.hasOwn(body, 'mobile')) {
      const mobile =
        typeof body.mobile === 'string' ? body.mobile.trim() : '';

      const digits = mobile.replace(/\D/g, '');

      if (
        !/^\+?[0-9\s()\-]{9,20}$/.test(mobile) ||
        digits.length < 9 ||
        digits.length > 15
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Please provide a valid mobile number.',
        });
      }

      changes.push('mobile = ?');
      values.push(mobile);
    }

    if (Object.hasOwn(body, 'academicLevel')) {
      if (
        typeof body.academicLevel !== 'string' ||
        !body.academicLevel.trim() ||
        body.academicLevel.trim().length > 50
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Academic level must contain between 1 and 50 characters.',
        });
      }

      changes.push('academic_level = ?');
      values.push(body.academicLevel.trim());
    }

    await pool.query(
      `UPDATE users SET ${changes.join(', ')} WHERE id = ?`,
      [...values, req.user.id]
    );

    const [rows] = await pool.query(
      `SELECT id, full_name, email, role, mobile,
              academic_level, status, created_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Account not found.',
      });
    }

    const user = rows[0];

    return res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully.',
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
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;