const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');

const router = express.Router();

const MAX_COMMENT_LENGTH = 1000;

router.use(authenticate);

// POST /api/reviews  (student only)
// Body: { bookingId, rating: 1 to 5, comment (optional) }
// Only for the student's own booking, once, after it is completed and paid.
router.post('/', authorize('student'), async (req, res, next) => {
    try {
        // req.body is undefined when no JSON is sent, so use an empty object then
        const body = req.body || {};
        const bookingId = body.bookingId;
        const rating = body.rating;
        const comment = body.comment === undefined || body.comment === null ? '' : body.comment;

        // 1. Check the request itself
        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({ status: 'error', message: 'A valid bookingId is required.' });
        }
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                status: 'error',
                message: 'rating must be a whole number from 1 to 5.',
            });
        }
        if (typeof comment !== 'string' || comment.trim().length > MAX_COMMENT_LENGTH) {
            return res.status(400).json({
                status: 'error',
                message: `comment must be text of ${MAX_COMMENT_LENGTH} characters or less.`,
            });
        }

        // 2. The booking must belong to this student.
        //    Someone else's booking gets the same 404, so ids are not revealed.
        const [bookings] = await pool.query(
            'SELECT id, tutor_profile_id, status FROM bookings WHERE id = ? AND student_id = ?',
            [bookingId, req.user.id]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Booking not found.' });
        }

        const booking = bookings[0];

        // 3. The session must be completed
        if (booking.status !== 'completed') {
            return res.status(409).json({
                status: 'error',
                message: 'You can review a session only after it is completed.',
            });
        }

        // 4. The session must be paid
        const [payments] = await pool.query(
            "SELECT id FROM payments WHERE booking_id = ? AND status = 'succeeded' LIMIT 1",
            [bookingId]
        );

        if (payments.length === 0) {
            return res.status(409).json({
                status: 'error',
                message: 'You can review a session only after it is paid.',
            });
        }

        // 5. Save it. booking_id is UNIQUE in the reviews table, so MySQL
        //    rejects a second review for the same booking.
        let result;
        try {
            [result] = await pool.query(
                `INSERT INTO reviews (booking_id, student_id, tutor_profile_id, rating, comment)
         VALUES (?, ?, ?, ?, ?)`,
                [bookingId, req.user.id, booking.tutor_profile_id, rating, comment.trim() || null]
            );
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    status: 'error',
                    message: 'You have already reviewed this session.',
                });
            }
            throw error;
        }

        return res.status(201).json({
            status: 'success',
            message: 'Thank you for your review.',
            data: {
                review: {
                    id: result.insertId,
                    bookingId: bookingId,
                    tutorId: booking.tutor_profile_id,
                    rating: rating,
                    comment: comment.trim(),
                },
            },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;