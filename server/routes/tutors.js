const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

function parseQualifications(value) {
    if (!value) return [];

    if (Array.isArray(value)) {
        return value.filter((item) => typeof item === 'string');
    }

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

router.use(authenticate);

router.use((req, res, next) => {
    if (req.user.role !== 'tutor') {
        return res.status(403).json({
            status: 'error',
            message: 'This operation is available to tutor accounts only.',
        });
    }

    next();
});

// GET /api/tutors/me
router.get('/me', async (req, res, next) => {
    try {
        const [profiles] = await pool.query(
            `SELECT
          id,
          user_id,
          headline,
          bio,
          hourly_rate,
          qualifications,
          verification_status,
          created_at,
          updated_at
       FROM tutor_profiles
       WHERE user_id = ?`,
            [req.user.id]
        );

        if (profiles.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Tutor profile not found. Please contact the project team.',
            });
        }

        const profile = profiles[0];

        const [offerings] = await pool.query(
            `SELECT
          id,
          subject,
          academic_level AS academicLevel
       FROM tutor_offerings
       WHERE tutor_profile_id = ?
       ORDER BY subject, academic_level`,
            [profile.id]
        );

        const [applications] = await pool.query(
            `SELECT id, status, submitted_at, reviewed_at, decision_reason
   FROM tutor_verification_applications
   WHERE tutor_profile_id = ?
   ORDER BY submitted_at DESC, id DESC
   LIMIT 1`,
            [profile.id]
        );
        const latest = applications[0];

        return res.status(200).json({
            status: 'success',
            data: {
                profile: {
                    id: profile.id,
                    userId: profile.user_id,
                    fullName: req.user.full_name,
                    headline: profile.headline || '',
                    bio: profile.bio || '',
                    hourlyRate: Number(profile.hourly_rate),
                    qualifications: parseQualifications(profile.qualifications),
                    offerings,
                    status: profile.verification_status,
                    createdAt: profile.created_at,
                    updatedAt: profile.updated_at,
                    latestApplication: latest
                        ? {
                            id: latest.id,
                            status: latest.status,
                            submittedAt: latest.submitted_at,
                            reviewedAt: latest.reviewed_at,
                            decisionReason: latest.decision_reason,
                        }
                        : null,
                },
            },
        });
    } catch (error) {
        next(error);
    }
});

// PUT /api/tutors/me
router.put('/me', async (req, res, next) => {
    let connection;
    let transactionStarted = false;

    try {
        const body = req.body;
        const allowedFields = [
            'headline',
            'bio',
            'hourlyRate',
            'qualifications',
            'offerings',
        ];

        function invalid(message) {
            const error = new Error(message);
            error.status = 400;
            throw error;
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            invalid('Provide a JSON object containing the tutor profile.');
        }

        if (
            Object.keys(body).some((field) => !allowedFields.includes(field))
        ) {
            invalid('The request contains unsupported tutor profile fields.');
        }

        if (
            allowedFields.some((field) => !Object.hasOwn(body, field))
        ) {
            invalid(
                'Provide headline, bio, hourlyRate, qualifications, and offerings.'
            );
        }

        if (
            typeof body.headline !== 'string' ||
            body.headline.trim().length > 200
        ) {
            invalid('Headline must be a string of at most 200 characters.');
        }

        if (
            typeof body.bio !== 'string' ||
            body.bio.trim().length > 5000
        ) {
            invalid('Description must be a string of at most 5000 characters.');
        }

        if (
            typeof body.hourlyRate !== 'number' ||
            !Number.isFinite(body.hourlyRate) ||
            body.hourlyRate < 0 ||
            body.hourlyRate > 99999999.99 ||
            Math.abs(
                body.hourlyRate * 100 - Math.round(body.hourlyRate * 100)
            ) > 0.000001
        ) {
            invalid(
                'Hourly rate must be a non-negative number with at most two decimal places.'
            );
        }

        if (
            !Array.isArray(body.qualifications) ||
            body.qualifications.length > 20 ||
            body.qualifications.some(
                (item) =>
                    typeof item !== 'string' ||
                    !item.trim() ||
                    item.trim().length > 300
            )
        ) {
            invalid(
                'Provide up to 20 qualifications, each containing 1 to 300 characters.'
            );
        }

        if (
            !Array.isArray(body.offerings) ||
            body.offerings.length > 30
        ) {
            invalid('Provide an array of up to 30 subject-level offerings.');
        }

        const offerings = body.offerings.map((offering) => {
            if (
                !offering ||
                typeof offering !== 'object' ||
                Array.isArray(offering) ||
                Object.keys(offering).some(
                    (key) => !['subject', 'academicLevel'].includes(key)
                ) ||
                typeof offering.subject !== 'string' ||
                !offering.subject.trim() ||
                offering.subject.trim().length > 100 ||
                typeof offering.academicLevel !== 'string' ||
                !offering.academicLevel.trim() ||
                offering.academicLevel.trim().length > 50
            ) {
                invalid(
                    'Each offering must contain a subject and academicLevel within the permitted lengths.'
                );
            }

            return {
                subject: offering.subject.trim(),
                academicLevel: offering.academicLevel.trim(),
            };
        });

        const offeringKeys = offerings.map((offering) =>
            JSON.stringify([
                offering.subject.toLowerCase(),
                offering.academicLevel.toLowerCase(),
            ])
        );

        if (new Set(offeringKeys).size !== offeringKeys.length) {
            invalid('Duplicate subject-level offerings are not allowed.');
        }

        const headline = body.headline.trim();
        const bio = body.bio.trim();
        const qualifications = [
            ...new Set(body.qualifications.map((item) => item.trim())),
        ];

        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        const [profiles] = await connection.query(
            `SELECT id, verification_status
       FROM tutor_profiles
       WHERE user_id = ?
       FOR UPDATE`,
            [req.user.id]
        );

        if (profiles.length === 0) {
            const error = new Error(
                'Tutor profile not found. Please contact the project team.'
            );
            error.status = 404;
            throw error;
        }

        const profile = profiles[0];

        if (profile.verification_status === 'pending') {
            const error = new Error(
                'Your profile is under review and cannot be edited right now.'
            );
            error.status = 409;
            throw error;
        }

        await connection.query(
            `UPDATE tutor_profiles
       SET headline = ?,
           bio = ?,
           hourly_rate = ?,
           qualifications = ?,
           verification_status = 'draft',
           is_verified = FALSE
       WHERE id = ?`,
            [
                headline,
                bio,
                body.hourlyRate,
                JSON.stringify(qualifications),
                profile.id,
            ]
        );

        await connection.query(
            'DELETE FROM tutor_offerings WHERE tutor_profile_id = ?',
            [profile.id]
        );

        for (const offering of offerings) {
            await connection.query(
                `INSERT INTO tutor_offerings
            (tutor_profile_id, subject, academic_level)
         VALUES (?, ?, ?)`,
                [
                    profile.id,
                    offering.subject,
                    offering.academicLevel,
                ]
            );
        }

        const [savedProfiles] = await connection.query(
            `SELECT id, user_id, headline, bio, hourly_rate,
              qualifications, verification_status,
              created_at, updated_at
       FROM tutor_profiles
       WHERE id = ?`,
            [profile.id]
        );

        const [savedOfferings] = await connection.query(
            `SELECT id, subject, academic_level AS academicLevel
       FROM tutor_offerings
       WHERE tutor_profile_id = ?
       ORDER BY subject, academic_level`,
            [profile.id]
        );

        const saved = savedProfiles[0];

        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            status: 'success',
            message:
                'Tutor profile draft saved. Submit it for verification when ready.',
            data: {
                profile: {
                    id: saved.id,
                    userId: saved.user_id,
                    fullName: req.user.full_name,
                    headline: saved.headline,
                    bio: saved.bio,
                    hourlyRate: Number(saved.hourly_rate),
                    qualifications: parseQualifications(saved.qualifications),
                    offerings: savedOfferings,
                    status: saved.verification_status,
                    createdAt: saved.created_at,
                    updatedAt: saved.updated_at,
                },
            },
        });
    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Tutor profile rollback failed:', rollbackError);
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                status: 'error',
                message:
                    'Two offerings conflict. Remove duplicate subject-level pairs.',
            });
        }

        if ([400, 404, 409].includes(error.status)) {
            return res.status(error.status).json({
                status: 'error',
                message: error.message,
            });
        }

        next(error);
    } finally {
        if (connection) connection.release();
    }
});

// POST /api/tutors/me/submit
router.post('/me/submit', async (req, res, next) => {
    let connection;
    let transactionStarted = false;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        const [profiles] = await connection.query(
            `SELECT id, headline, hourly_rate, qualifications,
              verification_status
       FROM tutor_profiles
       WHERE user_id = ?
       FOR UPDATE`,
            [req.user.id]
        );

        if (profiles.length === 0) {
            const error = new Error('Tutor profile not found.');
            error.status = 404;
            throw error;
        }

        const profile = profiles[0];

        if (!['draft', 'rejected'].includes(profile.verification_status)) {
            const error = new Error(
                'Only draft or rejected profiles can be submitted for review.'
            );
            error.status = 409;
            throw error;
        }

        const [offerings] = await connection.query(
            'SELECT COUNT(*) AS total FROM tutor_offerings WHERE tutor_profile_id = ?',
            [profile.id]
        );
        const [documents] = await connection.query(
            'SELECT COUNT(*) AS total FROM tutor_documents WHERE tutor_profile_id = ?',
            [profile.id]
        );

        const issues = [];

        if (!profile.headline || !profile.headline.trim()) {
            issues.push('a headline');
        }
        if (!(Number(profile.hourly_rate) > 0)) {
            issues.push('an hourly rate greater than zero');
        }
        if (
            parseQualifications(profile.qualifications).filter((q) => q.trim())
                .length === 0
        ) {
            issues.push('at least one qualification');
        }
        if (Number(offerings[0].total) === 0) {
            issues.push('at least one subject and academic level');
        }
        if (Number(documents[0].total) === 0) {
            issues.push('at least one qualification document');
        }

        if (issues.length > 0) {
            const error = new Error(
                `Complete your application before submitting: ${issues.join('; ')}.`
            );
            error.status = 422;
            error.issues = issues;
            throw error;
        }

        const [inserted] = await connection.query(
            `INSERT INTO tutor_verification_applications (tutor_profile_id)
       VALUES (?)`,
            [profile.id]
        );

        await connection.query(
            `UPDATE tutor_profiles
       SET verification_status = 'pending',
           is_verified = FALSE
       WHERE id = ?`,
            [profile.id]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            status: 'success',
            message: 'Application submitted for administrator review.',
            data: {
                applicationId: inserted.insertId,
                profileStatus: 'pending',
            },
        });
    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Submission rollback failed:', rollbackError);
            }
        }

        if ([404, 409, 422].includes(error.status)) {
            return res.status(error.status).json({
                status: 'error',
                message: error.message,
                issues: error.issues,
            });
        }

        next(error);
    } finally {
        if (connection) connection.release();
    }
});

module.exports = router;