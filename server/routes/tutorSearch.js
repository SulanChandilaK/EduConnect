const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// Day names must match what the availability API saves
const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// In the recommended order, a tutor with no reviews is ranked as if rated 3 out of 5
const DEFAULT_RATING = 3;

// Average rating (1 decimal) and number of reviews for each reviewed tutor
const RATING_JOIN = `LEFT JOIN (
        SELECT tutor_profile_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
        FROM reviews
        GROUP BY tutor_profile_id
      ) rv ON rv.tutor_profile_id = tp.id`;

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
    const day = String(req.query.day || '').trim();

    const parseNumber = (value) =>
      value === undefined || value === '' ? null : Number(value);
    const minPrice = parseNumber(req.query.minPrice);
    const maxPrice = parseNumber(req.query.maxPrice);
    const minRating = parseNumber(req.query.minRating);

    if (
      (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0))
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'minPrice and maxPrice must be non-negative numbers.',
      });
    }

    if (minRating !== null && !(minRating >= 1 && minRating <= 5)) {
      return res.status(400).json({
        status: 'error',
        message: 'minRating must be a number from 1 to 5.',
      });
    }

    if (day && !DAYS.includes(day)) {
      return res.status(400).json({
        status: 'error',
        message: 'day must be a full day name, from Monday to Sunday.',
      });
    }

    // 3. Sorting: only these options are allowed (never trust raw input in SQL)
    // "recommended" is our documented ordering:
    //   1) higher average rating (no reviews counts as DEFAULT_RATING)
    //   2) most open slots (on the chosen day, or in the whole week)
    //   3) earliest start time on the chosen day (only when a day is chosen)
    //   4) lower hourly rate
    let recommended = `COALESCE(rv.avg_rating, ${DEFAULT_RATING}) DESC, slot_count DESC, `;
    if (day) {
      recommended += 'av.first_slot ASC, ';
    }
    recommended += 'tp.hourly_rate ASC, tp.id ASC';

    const sortOptions = {
      recommended: recommended,
      newest: 'tp.created_at DESC, tp.id DESC',
      price_asc: 'tp.hourly_rate ASC, tp.id DESC',
      price_desc: 'tp.hourly_rate DESC, tp.id DESC',
    };
    const orderBy = sortOptions[req.query.sort] || sortOptions.recommended;

    // 4. Count each tutor's weekly slots (only the chosen day, if there is one)
    const slotParams = [];
    let slotWhere = '';
    if (day) {
      slotWhere = 'WHERE day_of_week = ?';
      slotParams.push(day);
    }
    const slotJoin = `LEFT JOIN (
        SELECT tutor_profile_id, COUNT(*) AS slot_count, MIN(start_time) AS first_slot
        FROM tutor_availability
        ${slotWhere}
        GROUP BY tutor_profile_id
      ) av ON av.tutor_profile_id = tp.id`;

    // 5. Build the WHERE clause. Always: verified + active only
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
    if (day) {
      // The tutor must have at least one slot on that day
      where.push('av.slot_count > 0');
    }
    if (minRating !== null) {
      // Tutors with no reviews have no average, so this filter leaves them out
      where.push('rv.avg_rating >= ?');
      params.push(minRating);
    }

    const fromClause = `FROM tutor_profiles tp
      JOIN users u ON u.id = tp.user_id
      ${slotJoin}
      ${RATING_JOIN}
      WHERE ${where.join(' AND ')}`;

    // The slot params come first because the join appears before the WHERE
    const allParams = [...slotParams, ...params];

    // 6. Count all matches (for the pagination info)
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total ${fromClause}`,
      allParams
    );

    // 7. Fetch just this page of tutors
    const [rows] = await pool.query(
      `SELECT tp.id, u.full_name, tp.headline, tp.bio, tp.hourly_rate,
              COALESCE(av.slot_count, 0) AS slot_count,
              rv.avg_rating, rv.review_count
       ${fromClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...allParams, limit, offset]
    );

    // 8. Fetch the subjects/levels for the tutors on this page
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

    // 9. Send only public fields (no email, mobile or documents)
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
          availableSlots: Number(row.slot_count), // on the chosen day, or per week
          rating: Number(row.avg_rating || 0), // 0 means no reviews yet
          reviewCount: Number(row.review_count || 0),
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

// ---- Single public tutor profile ------------------------------------------

function parseQualifications(value) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed)) {
      return parsed.filter((item) => typeof item === 'string');
    }
  } catch {
    // Older records may contain plain text instead of JSON.
  }

  return [String(value)];
}

// Turn weekly slot rows into { Monday: ["16:00", "17:00"], ... }
function groupSlotsByDay(rows) {
  const availability = {};

  for (const row of rows) {
    if (!availability[row.day_of_week]) {
      availability[row.day_of_week] = [];
    }
    availability[row.day_of_week].push(String(row.start_time).slice(0, 5)); // "16:00:00" -> "16:00"
  }

  return availability;
}

// GET /api/tutors/:id: one verified tutor's public profile (any logged-in user)
router.get(
  '/:id',
  // Only numeric ids are handled here. Anything else (such as "me") falls
  // through to the tutor-only router mounted after this one.
  (req, res, next) => (/^\d+$/.test(req.params.id) ? next() : next('route')),
  authenticate,
  async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT tp.id, u.full_name, tp.headline, tp.bio, tp.hourly_rate, tp.qualifications,
                rv.avg_rating, rv.review_count
         FROM tutor_profiles tp
         JOIN users u ON u.id = tp.user_id
         ${RATING_JOIN}
         WHERE tp.id = ?
           AND tp.verification_status = 'verified'
           AND u.status = 'active'`,
        [Number(req.params.id)]
      );

      // Same answer for "does not exist", "not verified" and "suspended",
      // so the endpoint does not reveal which tutor accounts exist.
      if (rows.length === 0) {
        return res.status(404).json({
          status: 'error',
          message: 'Tutor not found.',
        });
      }

      const tutor = rows[0];

      const [offerings] = await pool.query(
        `SELECT subject, academic_level
         FROM tutor_offerings
         WHERE tutor_profile_id = ?
         ORDER BY subject, academic_level`,
        [tutor.id]
      );

      const subjects = [...new Set(offerings.map((o) => o.subject))];
      const levels = [...new Set(offerings.map((o) => o.academic_level))];

      // The weekly slots the tutor saved with PUT /api/tutors/me/availability
      const [slots] = await pool.query(
        `SELECT day_of_week, start_time
         FROM tutor_availability
         WHERE tutor_profile_id = ?
         ORDER BY start_time`,
        [tutor.id]
      );

      // Only public fields: no email, mobile, user id or documents.
      return res.json({
        status: 'success',
        data: {
          tutor: {
            id: tutor.id,
            fullName: tutor.full_name,
            headline: tutor.headline || '',
            bio: tutor.bio || '',
            hourlyRate: Number(tutor.hourly_rate),
            qualifications: parseQualifications(tutor.qualifications),
            subjects,
            levels,
            offerings: offerings.map((o) => ({
              subject: o.subject,
              academicLevel: o.academic_level,
            })),
            photo: null, // no photo column yet
            status: 'verified',
            rating: Number(tutor.avg_rating || 0), // 0 means no reviews yet
            reviewCount: Number(tutor.review_count || 0),
            availability: groupSlotsByDay(slots), // {} means no slots saved yet
          },
        },
      });
    } catch (error) {
      console.error('Tutor profile lookup failed:', error);
      return res.status(500).json({
        status: 'error',
        message: 'Unable to load the tutor profile.',
      });
    }
  }
);

// ---- A tutor's reviews ------------------------------------------------------

// GET /api/tutors/:id/reviews: reviews of one verified tutor (any logged-in user)
router.get('/:id/reviews', authenticate, async (req, res) => {
  try {
    const tutorId = Number(req.params.id);

    if (!Number.isInteger(tutorId) || tutorId < 1) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid tutor id.',
      });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const offset = (page - 1) * limit;

    // Same rule as the public profile: verified and active tutors only
    const [tutors] = await pool.query(
      `SELECT tp.id, rv.avg_rating, rv.review_count
       FROM tutor_profiles tp
       JOIN users u ON u.id = tp.user_id
       ${RATING_JOIN}
       WHERE tp.id = ?
         AND tp.verification_status = 'verified'
         AND u.status = 'active'`,
      [tutorId]
    );

    if (tutors.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Tutor not found.',
      });
    }

    const total = Number(tutors[0].review_count || 0);

    const [rows] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, b.subject,
              student.full_name AS student_name
       FROM reviews r
       JOIN bookings b ON b.id = r.booking_id
       JOIN users student ON student.id = r.student_id
       WHERE r.tutor_profile_id = ?
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT ? OFFSET ?`,
      [tutorId, limit, offset]
    );

    return res.json({
      status: 'success',
      data: {
        rating: Number(tutors[0].avg_rating || 0), // 0 means no reviews yet
        reviewCount: total,
        reviews: rows.map((row) => ({
          id: row.id,
          // First name only, because many students are under 18
          studentName: row.student_name.trim().split(' ')[0],
          subject: row.subject,
          rating: row.rating,
          comment: row.comment || '',
          createdAt: row.created_at,
        })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Tutor reviews lookup failed:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Unable to load the reviews.',
    });
  }
});

module.exports = router;