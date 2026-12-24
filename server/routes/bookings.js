const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');
const { notifyBookingEvent } = require('../utils/notifications');

const router = express.Router();

// getUTCDay() numbers: 0 = Sunday ... 6 = Saturday
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SLOT_PATTERN = /^([01]\d|2[0-3]):00$/;

// Allowed values for GET /me?view=
const BOOKING_VIEWS = ['upcoming', 'past', 'cancelled'];

// Columns every booking response uses. DATE_FORMAT / TIME_FORMAT give plain
// strings ("2026-12-21", "16:00") so time zones cannot shift the date.
const BOOKING_COLUMNS = `
    b.id,
    b.tutor_profile_id,
    b.student_id,
    b.subject,
    DATE_FORMAT(b.session_date, '%Y-%m-%d') AS session_date,
    TIME_FORMAT(b.start_time, '%H:%i') AS start_time,
    b.hourly_rate,
    b.note,
    b.status,
    b.created_at,
    -- 1 when this booking has a successful payment
    EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = b.id AND p.status = 'succeeded') AS is_paid,
    -- 1 when the session is completed, paid and not reviewed yet
    (b.status = 'completed'
      AND EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = b.id AND p.status = 'succeeded')
      AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = b.id)
    ) AS can_review,
    tutor_user.full_name AS tutor_name,
    student.full_name AS student_name`;

const BOOKING_JOINS = `
    FROM bookings b
    JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
    JOIN users tutor_user ON tutor_user.id = tp.user_id
    JOIN users student ON student.id = b.student_id`;

// Database row -> the shape the frontend uses (see client/src/services/tutorService.js)
function toBooking(row) {
    return {
        id: row.id,
        tutorId: row.tutor_profile_id,
        tutorName: row.tutor_name,
        studentId: row.student_id,
        studentName: row.student_name,
        subject: row.subject,
        date: row.session_date,
        time: row.start_time,
        note: row.note || '',
        hourlyRate: Number(row.hourly_rate),
        status: row.status,
        isPaid: row.is_paid === 1, // MySQL returns 1 or 0
        canReview: row.can_review === 1,
        createdAt: row.created_at,
    };
}

// true only for a real calendar date such as "2026-12-21" (not "2026-02-30")
function isValidDate(dateText) {
    if (!DATE_PATTERN.test(dateText)) return false;
    const date = new Date(`${dateText}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateText;
}

// "Monday", "Tuesday", ... for a "YYYY-MM-DD" date
function dayNameOf(dateText) {
    return DAY_NAMES[new Date(`${dateText}T00:00:00Z`).getUTCDay()];
}

// Current Sri Lanka date and time as "YYYY-MM-DD HH:MM"
function nowInSriLanka() {
    // The 'sv-SE' locale prints dates as "2026-12-18 23:15:00"
    return new Date()
        .toLocaleString('sv-SE', { timeZone: 'Asia/Colombo' })
        .slice(0, 16);
}

async function findBookingById(bookingId) {
    const [rows] = await pool.query(
        `SELECT ${BOOKING_COLUMNS} ${BOOKING_JOINS} WHERE b.id = ?`,
        [bookingId]
    );
    return rows.length > 0 ? toBooking(rows[0]) : null;
}

router.use(authenticate);

// GET /api/bookings/booked-slots?tutorId=5&date=2026-12-21
// Times that are already taken (pending or accepted) for one tutor on one date.
router.get('/booked-slots', async (req, res, next) => {
    try {
        const tutorId = Number(req.query.tutorId);
        const date = String(req.query.date || '');

        if (!Number.isInteger(tutorId) || tutorId < 1 || !isValidDate(date)) {
            return res.status(400).json({
                status: 'error',
                message: 'tutorId (number) and date (YYYY-MM-DD) are required.',
            });
        }

        const [rows] = await pool.query(
            `SELECT TIME_FORMAT(start_time, '%H:%i') AS time
       FROM bookings
       WHERE tutor_profile_id = ?
         AND session_date = ?
         AND status IN ('pending', 'accepted')
       ORDER BY start_time`,
            [tutorId, date]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                slots: rows.map((row) => row.time),
            },
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/bookings  (student only)
// Body: { tutorId, subject, date: "YYYY-MM-DD", time: "HH:00", note }
router.post('/', authorize('student'), async (req, res, next) => {
    try {
        const tutorId = Number(req.body.tutorId);
        const subject = String(req.body.subject || '').trim();
        const date = String(req.body.date || '');
        const time = String(req.body.time || '');
        const note = String(req.body.note || '').trim();

        // 1. Check the request itself
        if (!Number.isInteger(tutorId) || tutorId < 1) {
            return res.status(400).json({ status: 'error', message: 'A valid tutorId is required.' });
        }
        if (!subject) {
            return res.status(400).json({ status: 'error', message: 'Please choose a subject.' });
        }
        if (!isValidDate(date) || !SLOT_PATTERN.test(time)) {
            return res.status(400).json({
                status: 'error',
                message: 'date must be YYYY-MM-DD and time must be a one-hour slot like "16:00".',
            });
        }
        if (note.length > 1000) {
            return res.status(400).json({ status: 'error', message: 'Note must be 1000 characters or less.' });
        }

        // 2. No bookings in the past (Sri Lanka time)
        if (`${date} ${time}` <= nowInSriLanka()) {
            return res.status(400).json({
                status: 'error',
                message: 'This time has already passed. Please choose a future slot.',
            });
        }

        // 3. The tutor must be verified and active
        const [tutors] = await pool.query(
            `SELECT tp.id, tp.hourly_rate
       FROM tutor_profiles tp
       JOIN users u ON u.id = tp.user_id
       WHERE tp.id = ?
         AND tp.verification_status = 'verified'
         AND u.status = 'active'`,
            [tutorId]
        );

        if (tutors.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Tutor not found.' });
        }

        const tutor = tutors[0];

        // 4. The tutor must teach this subject
        const [offerings] = await pool.query(
            'SELECT id FROM tutor_offerings WHERE tutor_profile_id = ? AND subject = ? LIMIT 1',
            [tutorId, subject]
        );

        if (offerings.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'This tutor does not teach that subject.',
            });
        }

        // 5. The slot must be in the tutor's weekly availability
        const [slots] = await pool.query(
            `SELECT id FROM tutor_availability
       WHERE tutor_profile_id = ? AND day_of_week = ? AND start_time = ?`,
            [tutorId, dayNameOf(date), time]
        );

        if (slots.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'The tutor is not available at this time.',
            });
        }

        // 6. Save the request. The unique key uq_active_booking lets only ONE
        //    pending/accepted booking exist per tutor, date and time, so if two
        //    students send the same slot at once, MySQL rejects the second one.
        let result;
        try {
            [result] = await pool.query(
                `INSERT INTO bookings
           (student_id, tutor_profile_id, subject, session_date, start_time, hourly_rate, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [req.user.id, tutorId, subject, date, time, tutor.hourly_rate, note || null]
            );
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    status: 'error',
                    message: 'That time slot was just taken. Please choose another.',
                });
            }
            throw error;
        }

        const booking = await findBookingById(result.insertId);

        // Tell the tutor about the new request
        await notifyBookingEvent(result.insertId, 'requested', req.user.id);

        return res.status(201).json({
            status: 'success',
            message: 'Booking request sent to the tutor.',
            data: { booking },
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/bookings/me?view=upcoming|past|cancelled
// Student: the requests they made. Tutor: the requests made to them.
// Without "view" every booking is returned.
router.get('/me', authorize('student', 'tutor'), async (req, res, next) => {
    try {
        const view = req.query.view;

        if (view !== undefined && !BOOKING_VIEWS.includes(view)) {
            return res.status(400).json({
                status: 'error',
                message: 'view must be "upcoming", "past" or "cancelled".',
            });
        }

        // Whose bookings to show
        let sql = `SELECT ${BOOKING_COLUMNS} ${BOOKING_JOINS}`;
        const params = [];

        if (req.user.role === 'student') {
            sql += ' WHERE b.student_id = ?';
        } else {
            sql += ' WHERE tp.user_id = ?';
        }
        params.push(req.user.id);

        // Which bookings to show. TIMESTAMP() joins the date and start time
        // so it can be compared with the current Sri Lanka time.
        const now = nowInSriLanka();

        if (view === 'upcoming') {
            sql += ` AND b.status IN ('pending', 'accepted')
         AND TIMESTAMP(b.session_date, b.start_time) > ?`;
            params.push(now);
        } else if (view === 'cancelled') {
            sql += " AND b.status = 'cancelled'";
        } else if (view === 'past') {
            // Everything that is not upcoming and not cancelled
            sql += ` AND b.status <> 'cancelled'
         AND NOT (b.status IN ('pending', 'accepted')
                  AND TIMESTAMP(b.session_date, b.start_time) > ?)`;
            params.push(now);
        }

        // Upcoming: soonest first. Past and cancelled: newest first.
        if (view === 'past' || view === 'cancelled') {
            sql += ' ORDER BY b.session_date DESC, b.start_time DESC';
        } else {
            sql += ' ORDER BY b.session_date, b.start_time';
        }

        const [rows] = await pool.query(sql, params);

        return res.status(200).json({
            status: 'success',
            data: {
                bookings: rows.map(toBooking),
            },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/bookings/:id/cancel  (student or tutor of this booking)
// Only pending or accepted bookings, and only before the session starts.
router.patch('/:id/cancel', authorize('student', 'tutor'), async (req, res, next) => {
    try {
        const bookingId = Number(req.params.id);

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'Invalid booking id.' });
        }

        // Only the student who made it or the tutor it was sent to can cancel.
        // Anyone else gets 404, so other people's booking ids are not revealed.
        const [rows] = await pool.query(
            `SELECT b.id, b.status,
              DATE_FORMAT(b.session_date, '%Y-%m-%d') AS session_date,
              TIME_FORMAT(b.start_time, '%H:%i') AS start_time
       FROM bookings b
       JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
       WHERE b.id = ? AND (b.student_id = ? OR tp.user_id = ?)`,
            [bookingId, req.user.id, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        const found = rows[0];

        if (!['pending', 'accepted'].includes(found.status)) {
            return res.status(409).json({
                status: 'error',
                message: `This booking is already ${found.status}.`,
            });
        }

        if (`${found.session_date} ${found.start_time}` <= nowInSriLanka()) {
            return res.status(409).json({
                status: 'error',
                message: 'This session has already started, so it cannot be cancelled.',
            });
        }

        // The status check in the WHERE stops a double click (or the other
        // person acting at the same moment) from changing it twice.
        const [result] = await pool.query(
            `UPDATE bookings SET status = 'cancelled'
       WHERE id = ? AND status IN ('pending', 'accepted')`,
            [bookingId]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                status: 'error',
                message: 'This booking was just changed. Please refresh.',
            });
        }

        const booking = await findBookingById(bookingId);

        // Tell the other person (student or tutor) about the cancellation
        await notifyBookingEvent(bookingId, 'cancelled', req.user.id);

        return res.status(200).json({
            status: 'success',
            message: 'Booking cancelled.',
            data: { booking },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/bookings/:id/complete  (tutor only)
// Only an accepted booking, and only after its start time has passed.
router.patch('/:id/complete', authorize('tutor'), async (req, res, next) => {
    try {
        const bookingId = Number(req.params.id);

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'Invalid booking id.' });
        }

        // Only the tutor this booking belongs to
        const [rows] = await pool.query(
            `SELECT b.id, b.status,
              DATE_FORMAT(b.session_date, '%Y-%m-%d') AS session_date,
              TIME_FORMAT(b.start_time, '%H:%i') AS start_time
       FROM bookings b
       JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
       WHERE b.id = ? AND tp.user_id = ?`,
            [bookingId, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        const found = rows[0];

        if (found.status !== 'accepted') {
            return res.status(409).json({
                status: 'error',
                message: `Only an accepted booking can be completed. This one is ${found.status}.`,
            });
        }

        if (`${found.session_date} ${found.start_time}` > nowInSriLanka()) {
            return res.status(409).json({
                status: 'error',
                message: 'You can mark this session complete only after it has started.',
            });
        }

        const [result] = await pool.query(
            "UPDATE bookings SET status = 'completed' WHERE id = ? AND status = 'accepted'",
            [bookingId]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                status: 'error',
                message: 'This booking was just changed. Please refresh.',
            });
        }

        const booking = await findBookingById(bookingId);

        // Tell the student the session is completed
        await notifyBookingEvent(bookingId, 'completed', req.user.id);

        return res.status(200).json({
            status: 'success',
            message: 'Session marked as completed.',
            data: { booking },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/bookings/:id  (tutor only)
// Body: { status: "accepted" } or { status: "declined" }
router.patch('/:id', authorize('tutor'), async (req, res, next) => {
    try {
        const bookingId = Number(req.params.id);
        const newStatus = req.body.status;

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'Invalid booking id.' });
        }
        if (!['accepted', 'declined'].includes(newStatus)) {
            return res.status(400).json({
                status: 'error',
                message: 'status must be "accepted" or "declined".',
            });
        }

        // Only the tutor this booking belongs to can change it.
        // Another tutor's booking gets the same 404, so ids are not revealed.
        const [rows] = await pool.query(
            `SELECT b.id, b.status
       FROM bookings b
       JOIN tutor_profiles tp ON tp.id = b.tutor_profile_id
       WHERE b.id = ? AND tp.user_id = ?`,
            [bookingId, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        if (rows[0].status !== 'pending') {
            return res.status(409).json({
                status: 'error',
                message: `This booking is already ${rows[0].status}.`,
            });
        }

        // "AND status = 'pending'" makes sure two clicks at the same time
        // cannot both change it.
        const [result] = await pool.query(
            "UPDATE bookings SET status = ? WHERE id = ? AND status = 'pending'",
            [newStatus, bookingId]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                status: 'error',
                message: 'This booking was already answered.',
            });
        }

        const booking = await findBookingById(bookingId);

        // Tell the student the tutor's answer ('accepted' or 'declined')
        await notifyBookingEvent(bookingId, newStatus, req.user.id);

        return res.status(200).json({
            status: 'success',
            message: newStatus === 'accepted' ? 'Booking accepted.' : 'Booking declined.',
            data: { booking },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;