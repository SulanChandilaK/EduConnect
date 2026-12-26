const express = require('express');
 
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');
 
const router = express.Router();
 
// Every route in this file uses both checks: logged in, and an admin
const adminOnly = [authenticate, requireAdmin];
 
// The two lists work the same way, so they share the code below.
// Levels are 50 characters because users and tutor_offerings store 50.
const LISTS = {
    subjects: { table: 'subjects', label: 'Subject', maxLength: 100 },
    levels: { table: 'academic_levels', label: 'Academic level', maxLength: 50 },
};
 
function validId(value) {
    return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}
 
function publicItem(row) {
    return { id: row.id, name: row.name, isActive: Boolean(row.is_active) };
}
 
// Returns an error message, or null when the name is fine
function checkName(list, name) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > list.maxLength) {
        return `${list.label} name must contain between 1 and ${list.maxLength} characters.`;
    }
    return null;
}
 
async function getList(list) {
    const [rows] = await pool.query(
        `SELECT id, name, is_active FROM ${list.table} ORDER BY name`
    );
    return rows.map(publicItem);
}
 
// GET /api/admin/settings
// Everything the admin settings page needs in one call
router.get('/settings', adminOnly, async (req, res, next) => {
    try {
        const subjects = await getList(LISTS.subjects);
        const levels = await getList(LISTS.levels);
        const [settings] = await pool.query(
            'SELECT commission_rate FROM commission_settings WHERE id = 1'
        );
 
        if (settings.length === 0) {
            throw new Error('Commission rate is missing from commission_settings.');
        }
 
        return res.status(200).json({
            status: 'success',
            data: {
                subjects,
                levels,
                commissionRate: Number(settings[0].commission_rate),
            },
        });
    } catch (error) {
        next(error);
    }
});
 
// Makes the "add" route for one list
function addItem(list) {
    return async (req, res, next) => {
        try {
            const body = req.body || {};
            const problem = checkName(list, body.name);
 
            if (problem) {
                return res.status(400).json({ status: 'error', message: problem });
            }
 
            const name = body.name.trim();
            const [result] = await pool.query(
                `INSERT INTO ${list.table} (name) VALUES (?)`,
                [name]
            );
 
            return res.status(201).json({
                status: 'success',
                message: `${list.label} added.`,
                data: { item: { id: result.insertId, name, isActive: true } },
            });
        } catch (error) {
            // The name column is UNIQUE. MySQL ignores capital letters here,
            // so "physics" and "Physics" count as the same name.
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    status: 'error',
                    message: 'This name is already in the list.',
                });
            }
            next(error);
        }
    };
}
 
// Makes the "rename, hide or show" route for one list
function updateItem(list) {
    return async (req, res, next) => {
        try {
            const body = req.body || {};
 
            if (!validId(req.params.id)) {
                return res.status(400).json({ status: 'error', message: 'Provide a valid ID.' });
            }
            if (body.name === undefined && body.isActive === undefined) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Provide a name or isActive to change.',
                });
            }
 
            const changes = [];
            const values = [];
 
            if (body.name !== undefined) {
                const problem = checkName(list, body.name);
                if (problem) {
                    return res.status(400).json({ status: 'error', message: problem });
                }
                changes.push('name = ?');
                values.push(body.name.trim());
            }
            if (body.isActive !== undefined) {
                if (typeof body.isActive !== 'boolean') {
                    return res.status(400).json({
                        status: 'error',
                        message: 'isActive must be true or false.',
                    });
                }
                changes.push('is_active = ?');
                values.push(body.isActive);
            }
 
            await pool.query(
                `UPDATE ${list.table} SET ${changes.join(', ')} WHERE id = ?`,
                [...values, req.params.id]
            );
 
            const [rows] = await pool.query(
                `SELECT id, name, is_active FROM ${list.table} WHERE id = ?`,
                [req.params.id]
            );
 
            if (rows.length === 0) {
                return res.status(404).json({
                    status: 'error',
                    message: `${list.label} not found.`,
                });
            }
 
            return res.status(200).json({
                status: 'success',
                message: `${list.label} updated.`,
                data: { item: publicItem(rows[0]) },
            });
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    status: 'error',
                    message: 'This name is already in the list.',
                });
            }
            next(error);
        }
    };
}
 
// POST /api/admin/subjects and /api/admin/levels   Body: { name }
router.post('/subjects', adminOnly, addItem(LISTS.subjects));
router.post('/levels', adminOnly, addItem(LISTS.levels));
 
// PATCH /api/admin/subjects/:id and /api/admin/levels/:id   Body: { name and/or isActive }
router.patch('/subjects/:id', adminOnly, updateItem(LISTS.subjects));
router.patch('/levels/:id', adminOnly, updateItem(LISTS.levels));
 
// PUT /api/admin/commission   Body: { commissionRate: 0 to 100 }
// Used for payments that succeed from now on. Old payments keep their saved amounts.
router.put('/commission', adminOnly, async (req, res, next) => {
    try {
        const body = req.body || {};
        const rate = body.commissionRate;
 
        // The column keeps 2 decimal places, so 12.5 and 12.55 are fine but 12.555 is not
        if (
            typeof rate !== 'number' ||
            !/^\d{1,3}(\.\d{1,2})?$/.test(String(rate)) ||
            rate > 100
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'commissionRate must be a number from 0 to 100 with up to 2 decimal places.',
            });
        }
 
        // updated_by records which admin changed the rate
        await pool.query(
            `INSERT INTO commission_settings (id, commission_rate, updated_by)
       VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE
         commission_rate = VALUES(commission_rate),
         updated_by = VALUES(updated_by)`,
            [rate, req.user.id]
        );
 
        return res.status(200).json({
            status: 'success',
            message: 'Commission rate saved.',
            data: { commissionRate: rate },
        });
    } catch (error) {
        next(error);
    }
});
 
module.exports = router;
 