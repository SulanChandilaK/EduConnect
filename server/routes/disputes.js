const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');
const { sriLankaTime } = require('../utils/notifications');

const router = express.Router();

const MAX_DESCRIPTION_LENGTH = 1000;

// Disputes are raised by the two people in a session
router.use(authenticate, authorize('student', 'tutor'));

function toDispute(row) {
    return {
        id: row.id,
        bookingId: row.booking_id,
        description: row.description,
        status: row.status,
        resolution: row.admin_resolution,
        createdAt: row.created_at,
    };
}

// POST /api/disputes
// Body: { bookingId, description }
// Only for the student or tutor of the session, after its start time.
router.post('/', async (req, res, next) => {
    let connection;

    try {
        const body = req.body || {};
        const bookingId = body.bookingId;
        const description = typeof body.description === 'string' ? body.description.trim() : '';

        // 1. Check the request itself
        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'A valid bookingId is required.' });
        }
        if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
            return res.status(400).json({
                status: 'error',
                message: `Describe the problem in 1 to ${MAX_DESCRIPTION_LENGTH} characters.`,
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 2. The user must be the student or the tutor of this booking.
        //    Someone else's booking gets the same 404, so ids are not revealed.
        //    FOR UPDATE locks the booking, so a double click can't make two disputes.
        const [bookings] = await connection.query(
            `SELECT b.id, b.status,
              DATE_FORMAT(TIMESTAMP(b.session_date, b.start_time), '%Y-%m-%d %H:%i') AS starts_at
       FROM bookings b
       JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
       WHERE b.id = ? AND (b.student_id = ? OR tp.user_id = ?)
       FOR UPDATE`,
            [bookingId, req.user.id, req.user.id]
        );

        if (bookings.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        // 3. The session must really have been booked, and its start time must have passed
        const booking = bookings[0];
        const started = booking.starts_at <= sriLankaTime(new Date());

        if (!['accepted', 'completed'].includes(booking.status) || !started) {
            await connection.rollback();
            return res.status(409).json({
                status: 'error',
                message: 'You can report a problem only for an accepted or completed session, after its start time.',
            });
        }

        // 4. One open dispute per person per session
        const [open] = await connection.query(
            `SELECT id FROM disputes
       WHERE booking_id = ? AND raised_by_user_id = ? AND status = 'open'
       LIMIT 1`,
            [bookingId, req.user.id]
        );

        if (open.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                status: 'error',
                message: 'You already have an open dispute for this session.',
            });
        }

        // 5. Save it
        const [result] = await connection.query(
            'INSERT INTO disputes (booking_id, raised_by_user_id, description) VALUES (?, ?, ?)',
            [bookingId, req.user.id, description]
        );
        const [rows] = await connection.query('SELECT * FROM disputes WHERE id = ?', [
            result.insertId,
        ]);
        await connection.commit();

        return res.status(201).json({
            status: 'success',
            message: 'Your problem was reported. An administrator will review it.',
            data: { dispute: toDispute(rows[0]) },
        });
    } catch (error) {
        if (connection) await connection.rollback();
        next(error);
    } finally {
        if (connection) connection.release();
    }
});

// GET /api/disputes/me
// The disputes this user raised, newest first
router.get('/me', async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM disputes WHERE raised_by_user_id = ? ORDER BY created_at DESC, id DESC',
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            data: { disputes: rows.map(toDispute) },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;