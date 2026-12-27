const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');

const router = express.Router();

// Every route in this file is for admins only
router.use(authenticate, requireAdmin);

// GET /api/admin/reports
// All-time totals: users, bookings by status, revenue, commission and tutor performance.
router.get('/', async (req, res, next) => {
    try {
        // 1. Students and tutors, including suspended ones. Admins are not counted.
        const [userRows] = await pool.query(
            "SELECT role, COUNT(*) AS total FROM users WHERE role IN ('student', 'tutor') GROUP BY role"
        );

        const users = { students: 0, tutors: 0 };
        for (const row of userRows) {
            if (row.role === 'student') users.students = Number(row.total);
            if (row.role === 'tutor') users.tutors = Number(row.total);
        }

        // 2. Bookings by status. GROUP BY skips a status with no bookings, so start every one at 0.
        const [bookingRows] = await pool.query(
            'SELECT status, COUNT(*) AS total FROM bookings GROUP BY status'
        );

        const bookings = { pending: 0, accepted: 0, completed: 0, declined: 0, cancelled: 0 };
        for (const row of bookingRows) {
            bookings[row.status] = Number(row.total);
        }

        // 3. Money from successful payments only. COALESCE gives 0 when there are none yet.
        const [moneyRows] = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) AS revenue,
              COALESCE(SUM(commission_amount), 0) AS commission
       FROM payments
       WHERE status = 'succeeded'`
        );

        // 4. Tutors with at least one completed session, highest earnings first.
        //    Each total is worked out in its own subquery, so joining them
        //    can't count the same booking, payment or review twice.
        const [tutorRows] = await pool.query(
            `SELECT tp.id, u.full_name, s.sessions,
              COALESCE(e.earnings, 0) AS earnings,
              COALESCE(rv.avg_rating, 0) AS rating,
              COALESCE(rv.review_count, 0) AS review_count
       FROM tutor_profiles tp
       JOIN users u ON u.id = tp.user_id
       JOIN (
         SELECT tutor_profile_id, COUNT(*) AS sessions
         FROM bookings
         WHERE status = 'completed'
         GROUP BY tutor_profile_id
       ) s ON s.tutor_profile_id = tp.id
       LEFT JOIN (
         SELECT b.tutor_profile_id, SUM(p.tutor_earning) AS earnings
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         WHERE p.status = 'succeeded'
         GROUP BY b.tutor_profile_id
       ) e ON e.tutor_profile_id = tp.id
       LEFT JOIN (
         SELECT tutor_profile_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY tutor_profile_id
       ) rv ON rv.tutor_profile_id = tp.id
       ORDER BY earnings DESC, s.sessions DESC, tp.id`
        );

        return res.status(200).json({
            status: 'success',
            data: {
                users,
                bookings,
                revenue: Number(moneyRows[0].revenue),
                commission: Number(moneyRows[0].commission),
                tutors: tutorRows.map((row) => ({
                    id: row.id,
                    name: row.full_name,
                    sessions: Number(row.sessions),
                    earnings: Number(row.earnings),
                    rating: Number(row.rating), // 0 means no reviews yet
                    reviewCount: Number(row.review_count),
                })),
            },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;