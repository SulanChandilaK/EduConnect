const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');
const { notifyDisputeResolved } = require('../utils/notifications');

const router = express.Router();

const MAX_RESOLUTION_LENGTH = 1000;

// Every route in this file is for admins only
router.use(authenticate, requireAdmin);

const DISPUTE_QUERY = `
    SELECT d.id, d.booking_id, d.description, d.status, d.admin_resolution, d.created_at,
           u.full_name, u.role
    FROM disputes d
    JOIN users u ON u.id = d.raised_by_user_id`;

function toDispute(row) {
    return {
        id: row.id,
        bookingId: row.booking_id,
        raisedBy: row.full_name,
        raisedByRole: row.role,
        description: row.description,
        status: row.status,
        resolution: row.admin_resolution,
        createdAt: row.created_at,
    };
}

// GET /api/admin/disputes?status=open
// Oldest first, so the person who waited longest is at the top
router.get('/', async (req, res, next) => {
    try {
        const status = req.query.status ?? 'open';

        if (!['open', 'resolved'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Status must be open or resolved.',
            });
        }

        const [rows] = await pool.query(
            `${DISPUTE_QUERY} WHERE d.status = ? ORDER BY d.created_at, d.id`,
            [status]
        );

        return res.status(200).json({
            status: 'success',
            data: { disputes: rows.map(toDispute) },
        });
    } catch (error) {
        next(error);
    }
});

// PATCH /api/admin/disputes/:id/resolve
// Body: { resolution }
router.patch('/:id/resolve', async (req, res, next) => {
    try {
        const body = req.body || {};
        const resolution = typeof body.resolution === 'string' ? body.resolution.trim() : '';

        if (!/^[1-9]\d*$/.test(req.params.id) || Number(req.params.id) > 2147483647) {
            return res.status(400).json({ status: 'error', message: 'Provide a valid dispute ID.' });
        }
        if (!resolution || resolution.length > MAX_RESOLUTION_LENGTH) {
            return res.status(400).json({
                status: 'error',
                message: `Provide a resolution of 1 to ${MAX_RESOLUTION_LENGTH} characters.`,
            });
        }

        // "AND status = 'open'" means only the first admin can resolve it
        const [result] = await pool.query(
            `UPDATE disputes SET status = 'resolved', admin_resolution = ?
       WHERE id = ? AND status = 'open'`,
            [resolution, req.params.id]
        );

        const [rows] = await pool.query(`${DISPUTE_QUERY} WHERE d.id = ?`, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Dispute not found.' });
        }
        if (result.affectedRows === 0) {
            return res.status(409).json({
                status: 'error',
                message: 'This dispute is already resolved.',
            });
        }

        // Tell the student and the tutor
        await notifyDisputeResolved(rows[0].booking_id, resolution);

        return res.status(200).json({
            status: 'success',
            message: 'Dispute resolved.',
            data: { dispute: toDispute(rows[0]) },
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;