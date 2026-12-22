const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// Database row -> the shape the frontend uses
function toNotification(row) {
    return {
        id: row.id,
        bookingId: row.booking_id,
        message: row.message,
        isRead: Boolean(row.is_read),
        createdAt: row.created_at,
    };
}

router.use(authenticate);

// GET /api/notifications
// The logged-in user's latest 50 notifications (newest first) and how many are unread.
router.get('/', async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, booking_id, message, is_read, created_at
       FROM notifications
       WHERE recipient_user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`,
            [req.user.id]
        );

        const [countRows] = await pool.query(
            'SELECT COUNT(*) AS unread FROM notifications WHERE recipient_user_id = ? AND is_read = FALSE',
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                notifications: rows.map(toNotification),
                unreadCount: Number(countRows[0].unread),
            },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/notifications/read-all
// Marks all of the user's notifications as read.
router.patch('/read-all', async (req, res, next) => {
    try {
        const [result] = await pool.query(
            'UPDATE notifications SET is_read = TRUE WHERE recipient_user_id = ? AND is_read = FALSE',
            [req.user.id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'All notifications marked as read.',
            data: { updated: result.affectedRows },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/notifications/:id/read
// Marks one notification as read. Only the person it was sent to can do this.
router.patch('/:id/read', async (req, res, next) => {
    try {
        const notificationId = Number(req.params.id);

        if (!Number.isInteger(notificationId) || notificationId < 1) {
            return res.status(400).json({ status: 'error', message: 'Invalid notification id.' });
        }

        const [rows] = await pool.query(
            `SELECT id, booking_id, message, is_read, created_at
       FROM notifications
       WHERE id = ? AND recipient_user_id = ?`,
            [notificationId, req.user.id]
        );

        // Someone else's notification gets the same 404, so ids are not revealed
        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Notification not found.' });
        }

        await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = ?', [notificationId]);

        const notification = toNotification(rows[0]);
        notification.isRead = true;

        return res.status(200).json({
            status: 'success',
            message: 'Notification marked as read.',
            data: { notification },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;