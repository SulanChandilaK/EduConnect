const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// GET /api/tutors: search verified tutors (any logged-in user)
router.get('/', authenticate, async (req, res) => {
  try {
    // 1. Read pagination from the URL, with safe limits
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
    const offset = (page - 1) * limit;

    // 2. Read filters
    const subject = String(req.query.subject || '').trim();
    const level = String(req.query.level || '').trim();

    const parsePrice = (value) =>
      value === undefined || value === '' ? null : Number(value);
    const minPrice = parsePrice(req.query.minPrice);
    const maxPrice = parsePrice(req.query.maxPrice);

    if (
      (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0))
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'minPrice and maxPrice must be non-negative numbers.',
      });
    }

    // 3. Sorting: only these options are allowed (never trust raw input in SQL)
    const sortOptions = {
      newest: 'tp.created_at DESC, tp.id DESC',
      price_asc: 'tp.hourly_rate ASC, tp.id DESC',
      price_desc: 'tp.hourly_rate DESC, tp.id DESC',
    };
    const orderBy = sortOptions[req.query.sort] || sortOptions.newest;

    // 4. Build the WHERE clause. Always: verified + active only
    const where = ["tp.verification_status = 'verified'", "u.status = 'active'"];
    const params = [];

    if (subject || level) {
      // Subject and level must match on the SAME offering row
      let offering =
        'EXISTS (SELECT 1 FROM tutor_offerings o WHERE o.tutor_profile_id = tp.id';
      if (subject) {
        offering += ' AND o.subject = ?';
        params.push(subject);
      }
      if (level) {
        offering += ' AND o.academic_level = ?';
        params.push(level);
      }
      where.push(`${offering})`);
    }
    if (minPrice !== null) {
      where.push('tp.hourly_rate >= ?');
      params.push(minPrice);
    }
    if (maxPrice !== null) {
      where.push('tp.hourly_rate <= ?');
      params.push(maxPrice);
    }

    const fromClause = `FROM tutor_profiles tp
      JOIN users u ON u.id = tp.user_id
      WHERE ${where.join(' AND ')}`;

    // 5. Count all matches (for the pagination info)
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total ${fromClause}`,
      params
    );

    // 6. Fetch just this page of tutors
    const [rows] = await pool.query(
      `SELECT tp.id, u.full_name, tp.headline, tp.bio, tp.hourly_rate
       ${fromClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    // 7. Fetch the subjects/levels for the tutors on this page
    const subjectsByTutor = {};
    const levelsByTutor = {};
    if (rows.length > 0) {
      const [offerings] = await pool.query(
        `SELECT tutor_profile_id, subject, academic_level
         FROM tutor_offerings
         WHERE tutor_profile_id IN (?)
         ORDER BY subject, academic_level`,
        [rows.map((row) => row.id)]
      );
      for (const o of offerings) {
        const subjects = (subjectsByTutor[o.tutor_profile_id] ||= []);
        const levels = (levelsByTutor[o.tutor_profile_id] ||= []);
        if (!subjects.includes(o.subject)) subjects.push(o.subject);
        if (!levels.includes(o.academic_level)) levels.push(o.academic_level);
      }
    }

    // 8. Send only public fields (no email, mobile or documents)
    return res.json({
      status: 'success',
      data: {
        tutors: rows.map((row) => ({
          id: row.id,
          fullName: row.full_name,
          headline: row.headline,
          bio: row.bio,
          hourlyRate: Number(row.hourly_rate),
          subjects: subjectsByTutor[row.id] || [],
          levels: levelsByTutor[row.id] || [],
          rating: 0, // placeholder until reviews (Module 7) exist
          reviewCount: 0,
        })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Tutor search failed:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Unable to search tutors.',
    });
  }
});

module.exports = router;