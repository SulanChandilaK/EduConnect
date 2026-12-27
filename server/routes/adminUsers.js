const express = require('express');
const bcrypt = require('bcryptjs');
 
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');
 
const router = express.Router();
 
const ALLOWED_FIELDS = ['fullName', 'email', 'mobile', 'academicLevel', 'status'];
 
// Never select password_hash here, so it can't be sent to the frontend by mistake
const USER_COLUMNS =
    'id, full_name, email, role, mobile, academic_level, status, created_at';
 
// Every route in this file is for admins only
router.use(authenticate, requireAdmin);
 
function validId(value) {
    return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}
 
// Turns a database row into the object the frontend expects
function publicUser(row) {
    return {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        role: row.role,
        mobile: row.mobile,
        academicLevel: row.academic_level,
        status: row.status,
        createdAt: row.created_at,
    };
}
 
// Finds one student or tutor. Admin accounts are never returned,
// so they can't be edited, suspended or deleted from here.
async function findUser(userId) {
    const [rows] = await pool.query(
        `SELECT ${USER_COLUMNS} FROM users WHERE id = ? AND role IN ('student', 'tutor')`,
        [userId]
    );
    return rows.length > 0 ? rows[0] : null;
}
 
// Each check returns an error message, or null when the value is fine
function checkFullName(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 150) {
        return 'Full name must contain between 1 and 150 characters.';
    }
    return null;
}
 
function checkEmail(value) {
    if (
        typeof value !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
        value.trim().length > 150
    ) {
        return 'A valid email address is required.';
    }
    return null;
}
 
function checkMobile(value) {
    const mobile = typeof value === 'string' ? value.trim() : '';
    const digits = mobile.replace(/\D/g, '');
 
    if (
        !/^\+?[0-9\s()\-]{9,20}$/.test(mobile) ||
        digits.length < 9 ||
        digits.length > 15
    ) {
        return 'Please provide a valid mobile number.';
    }
    return null;
}
 
// The level is optional, so empty text and null are fine
function checkAcademicLevel(value) {
    if (value === null) return null;
    if (typeof value !== 'string' || value.trim().length > 50) {
        return 'Academic level must be text of 50 characters or less.';
    }
    return null;
}
 
// GET /api/admin/users
// All student and tutor accounts, newest first
router.get('/', async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            `SELECT ${USER_COLUMNS} FROM users
       WHERE role IN ('student', 'tutor')
       ORDER BY created_at DESC, id DESC`
        );
 
        return res.status(200).json({
            status: 'success',
            data: { users: rows.map(publicUser) },
        });
    } catch (error) {
        next(error);
    }
});
 
// POST /api/admin/users
// Body: { fullName, email, mobile, role, password, academicLevel (students, optional) }
router.post('/', async (req, res, next) => {
    let connection;
 
    try {
        const body = req.body || {};
        const academicLevel = body.academicLevel === undefined ? null : body.academicLevel;
 
        // 1. Check the request
        const problem =
            checkFullName(body.fullName) ||
            checkEmail(body.email) ||
            checkMobile(body.mobile) ||
            checkAcademicLevel(academicLevel);
 
        if (problem) {
            return res.status(400).json({ status: 'error', message: problem });
        }
        if (!['student', 'tutor'].includes(body.role)) {
            return res.status(400).json({
                status: 'error',
                message: "Role must be 'student' or 'tutor'.",
            });
        }
        if (typeof body.password !== 'string' || body.password.length < 8) {
            return res.status(400).json({
                status: 'error',
                message: 'Password must be at least 8 characters long.',
            });
        }
 
        // 2. Only students have an academic level
        const level =
            body.role === 'student' && academicLevel ? academicLevel.trim() || null : null;
        const passwordHash = await bcrypt.hash(body.password, 10);
 
        // 3. A tutor needs a user row and a profile row, so save both or neither
        connection = await pool.getConnection();
        await connection.beginTransaction();
 
        const [result] = await connection.query(
            `INSERT INTO users (full_name, email, password_hash, role, mobile, academic_level)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [
                body.fullName.trim(),
                body.email.trim().toLowerCase(),
                passwordHash,
                body.role,
                body.mobile.trim(),
                level,
            ]
        );
 
        if (body.role === 'tutor') {
            await connection.query('INSERT INTO tutor_profiles (user_id) VALUES (?)', [
                result.insertId,
            ]);
        }
 
        await connection.commit();
 
        const user = await findUser(result.insertId);
 
        return res.status(201).json({
            status: 'success',
            message: 'Account created.',
            data: { user: publicUser(user) },
        });
    } catch (error) {
        if (connection) await connection.rollback();
 
        // The email column is UNIQUE, so MySQL refuses a second account
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                status: 'error',
                message: 'An account with this email already exists.',
            });
        }
        next(error);
    } finally {
        if (connection) connection.release();
    }
});
 
// PATCH /api/admin/users/:id
// Body: any of { fullName, email, mobile, academicLevel, status }
// status is 'active' or 'suspended'
router.patch('/:id', async (req, res, next) => {
    try {
        const body = req.body || {};
        const fields = Object.keys(body);
 
        if (!validId(req.params.id)) {
            return res.status(400).json({ status: 'error', message: 'Provide a valid user ID.' });
        }
        if (
            fields.length === 0 ||
            fields.some((field) => !ALLOWED_FIELDS.includes(field))
        ) {
            return res.status(400).json({
                status: 'error',
                message: `Provide at least one of: ${ALLOWED_FIELDS.join(', ')}.`,
            });
        }
 
        const user = await findUser(req.params.id);
        if (!user) {
            return res.status(404).json({ status: 'error', message: 'Account not found.' });
        }
 
        // Check each field that was sent, and collect the changes
        const changes = [];
        const values = [];
        let problem = null;
 
        if (body.fullName !== undefined) {
            problem = problem || checkFullName(body.fullName);
            changes.push('full_name = ?');
            values.push(String(body.fullName).trim());
        }
        if (body.email !== undefined) {
            problem = problem || checkEmail(body.email);
            changes.push('email = ?');
            values.push(String(body.email).trim().toLowerCase());
        }
        if (body.mobile !== undefined) {
            problem = problem || checkMobile(body.mobile);
            changes.push('mobile = ?');
            values.push(String(body.mobile).trim());
        }
        if (body.academicLevel !== undefined) {
            problem = problem || checkAcademicLevel(body.academicLevel);
            const level = String(body.academicLevel || '').trim();
            changes.push('academic_level = ?');
            // Only students have an academic level
            values.push(user.role === 'student' && level ? level : null);
        }
        if (body.status !== undefined) {
            if (!['active', 'suspended'].includes(body.status)) {
                problem = problem || "Status must be 'active' or 'suspended'.";
            }
            changes.push('status = ?');
            values.push(body.status);
        }
 
        if (problem) {
            return res.status(400).json({ status: 'error', message: problem });
        }
 
        await pool.query(`UPDATE users SET ${changes.join(', ')} WHERE id = ?`, [
            ...values,
            user.id,
        ]);
 
        const saved = await findUser(user.id);
        if (!saved) {
            return res.status(404).json({ status: 'error', message: 'Account not found.' });
        }
 
        return res.status(200).json({
            status: 'success',
            message: 'Account updated.',
            data: { user: publicUser(saved) },
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                status: 'error',
                message: 'An account with this email already exists.',
            });
        }
        next(error);
    }
});
 
// DELETE /api/admin/users/:id
// Only for accounts with no bookings and no uploaded documents.
// Other accounts must be suspended, so their records are kept.
router.delete('/:id', async (req, res, next) => {
    let connection;
 
    try {
        if (!validId(req.params.id)) {
            return res.status(400).json({ status: 'error', message: 'Provide a valid user ID.' });
        }
 
        const user = await findUser(req.params.id);
        if (!user) {
            return res.status(404).json({ status: 'error', message: 'Account not found.' });
        }
 
        connection = await pool.getConnection();
        await connection.beginTransaction();
 
        // Lock the tutor profile, so no document can be uploaded while we check
        const [profiles] = await connection.query(
            'SELECT id FROM tutor_profiles WHERE user_id = ? FOR UPDATE',
            [user.id]
        );
        const profileId = profiles.length > 0 ? profiles[0].id : null;
 
        const [bookings] = await connection.query(
            'SELECT id FROM bookings WHERE student_id = ? OR tutor_profile_id = ? LIMIT 1',
            [user.id, profileId]
        );
        const [documents] = await connection.query(
            'SELECT id FROM tutor_documents WHERE tutor_profile_id = ? LIMIT 1',
            [profileId]
        );
 
        if (bookings.length > 0 || documents.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                status: 'error',
                message:
                    'This account has bookings or uploaded documents, so it cannot be deleted. Suspend it instead.',
            });
        }
 
        await connection.query('DELETE FROM users WHERE id = ?', [user.id]);
        await connection.commit();
 
        return res.status(200).json({ status: 'success', message: 'Account deleted.' });
    } catch (error) {
        if (connection) await connection.rollback();
 
        // A booking was made while we were checking. MySQL refuses the delete.
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                status: 'error',
                message: 'This account is in use, so it cannot be deleted. Suspend it instead.',
            });
        }
        next(error);
    } finally {
        if (connection) connection.release();
    }
});
 
module.exports = router;
 