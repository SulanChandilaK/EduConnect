const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');

const router = express.Router();

// Same day names the frontend uses (client/src/mocks/tutors.js)
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// One-hour slots that start on the hour, e.g. "08:00" or "16:00"
const SLOT_PATTERN = /^([01]\d|2[0-3]):00$/;

// Find the logged-in tutor's profile id
async function findTutorProfileId(userId) {
    const [rows] = await pool.query(
        'SELECT id FROM tutor_profiles WHERE user_id = ?',
        [userId]
    );
    return rows.length > 0 ? rows[0].id : null;
}

// Turn database rows into { Monday: ["16:00", "17:00"], ... }
function rowsToAvailability(rows) {
    const availability = {};

    for (const day of DAYS) {
        const slots = rows
            .filter((row) => row.day_of_week === day)
            .map((row) => String(row.start_time).slice(0, 5)) // "16:00:00" -> "16:00"
            .sort();

        if (slots.length > 0) {
            availability[day] = slots;
        }
    }

    return availability;
}

router.use(authenticate);
router.use(authorize('tutor'));

// GET /api/tutors/me/availability
router.get('/me/availability', async (req, res, next) => {
    try {
        const profileId = await findTutorProfileId(req.user.id);

        if (!profileId) {
            return res.status(404).json({
                status: 'error',
                message: 'Tutor profile not found. Please contact the project team.',
            });
        }

        const [rows] = await pool.query(
            `SELECT day_of_week, start_time
       FROM tutor_availability
       WHERE tutor_profile_id = ?`,
            [profileId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                availability: rowsToAvailability(rows),
            },
        });
    } catch (error) {
        next(error);
    }
});

// PUT /api/tutors/me/availability
// Replaces the whole week. Does NOT change verification_status.
router.put('/me/availability', async (req, res, next) => {
    const availability = req.body.availability;

    // 1. Validate the shape: { Monday: ["16:00"], ... }
    if (!availability || typeof availability !== 'object' || Array.isArray(availability)) {
        return res.status(400).json({
            status: 'error',
            message: 'availability must be an object, for example { "Monday": ["16:00"] }.',
        });
    }

    const newSlots = [];

    for (const day of Object.keys(availability)) {
        if (!DAYS.includes(day)) {
            return res.status(400).json({
                status: 'error',
                message: `Unknown day "${day}". Use full day names, Monday to Sunday.`,
            });
        }

        const slots = availability[day];

        if (!Array.isArray(slots)) {
            return res.status(400).json({
                status: 'error',
                message: `Slots for ${day} must be a list of times.`,
            });
        }

        for (const slot of slots) {
            if (typeof slot !== 'string' || !SLOT_PATTERN.test(slot)) {
                return res.status(400).json({
                    status: 'error',
                    message: `Invalid time "${slot}" on ${day}. Use one-hour slots like "16:00".`,
                });
            }

            // Skip duplicates such as ["16:00", "16:00"]
            const alreadyAdded = newSlots.some((s) => s.day === day && s.time === slot);
            if (!alreadyAdded) {
                newSlots.push({ day, time: slot });
            }
        }
    }

    let connection;

    try {
        const profileId = await findTutorProfileId(req.user.id);

        if (!profileId) {
            return res.status(404).json({
                status: 'error',
                message: 'Tutor profile not found. Please contact the project team.',
            });
        }

        // 2. Delete the old week and insert the new one in ONE transaction,
        //    so a failure never leaves the tutor with half a week saved.
        connection = await pool.getConnection();
        await connection.beginTransaction();

        await connection.query(
            'DELETE FROM tutor_availability WHERE tutor_profile_id = ?',
            [profileId]
        );

        for (const slot of newSlots) {
            await connection.query(
                `INSERT INTO tutor_availability (tutor_profile_id, day_of_week, start_time)
         VALUES (?, ?, ?)`,
                [profileId, slot.day, slot.time]
            );
        }

        await connection.commit();

        // 3. Send back what is now saved
        const [rows] = await pool.query(
            `SELECT day_of_week, start_time
       FROM tutor_availability
       WHERE tutor_profile_id = ?`,
            [profileId]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Weekly availability saved.',
            data: {
                availability: rowsToAvailability(rows),
            },
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Availability rollback failed:', rollbackError);
            }
        }
        next(error);
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;