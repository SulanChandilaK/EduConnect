const express = require('express');
const path = require('node:path');
const os = require('node:os');

const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');

const router = express.Router();

const DOCUMENT_DIR = path.join(
    os.homedir(),
    'EduConnect-private',
    'tutor-documents'
);

const STORAGE_KEY_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|png|jpg)$/i;

function validId(value) {
    return (
        /^[1-9]\d*$/.test(value) &&
        Number.isSafeInteger(Number(value)) &&
        Number(value) <= 2147483647
    );
}

function parseQualifications(value) {
    if (!value) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
            return parsed.filter((item) => typeof item === 'string');
        }
    } catch {
        // Older records may contain plain text.
    }
    return [String(value)];
}

router.use(authenticate, requireAdmin);

// GET /api/admin/tutor-applications?status=pending
router.get('/tutor-applications', async (req, res, next) => {
    try {
        const status = req.query.status ?? 'pending';

        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Status must be pending, approved, or rejected.',
            });
        }

        const [rows] = await pool.query(
            `SELECT
          a.id,
          a.status,
          a.submitted_at,
          a.reviewed_at,
          u.full_name,
          u.email,
          p.headline,
          p.hourly_rate,
          (SELECT COUNT(*) FROM tutor_documents d
            WHERE d.tutor_profile_id = p.id) AS document_count
       FROM tutor_verification_applications a
       JOIN tutor_profiles p ON p.id = a.tutor_profile_id
       JOIN users u ON u.id = p.user_id
       WHERE a.status = ?
       ORDER BY a.submitted_at ASC, a.id ASC
       LIMIT 100`,
            [status]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                applications: rows.map((row) => ({
                    id: row.id,
                    status: row.status,
                    submittedAt: row.submitted_at,
                    reviewedAt: row.reviewed_at,
                    tutorName: row.full_name,
                    tutorEmail: row.email,
                    headline: row.headline,
                    hourlyRate: Number(row.hourly_rate),
                    documentCount: Number(row.document_count),
                })),
            },
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/admin/tutor-applications/:id
router.get('/tutor-applications/:id', async (req, res, next) => {
    try {
        if (!validId(req.params.id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Provide a valid application ID.',
            });
        }

        const [rows] = await pool.query(
            `SELECT
          a.id, a.status, a.submitted_at, a.reviewed_at, a.decision_reason,
          p.id AS profile_id, p.headline, p.bio, p.hourly_rate, p.qualifications,
          u.full_name, u.email, u.mobile
       FROM tutor_verification_applications a
       JOIN tutor_profiles p ON p.id = a.tutor_profile_id
       JOIN users u ON u.id = p.user_id
       WHERE a.id = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Application not found.',
            });
        }

        const row = rows[0];

        const [offerings] = await pool.query(
            `SELECT subject, academic_level AS academicLevel
       FROM tutor_offerings
       WHERE tutor_profile_id = ?
       ORDER BY subject, academic_level`,
            [row.profile_id]
        );

        const [documents] = await pool.query(
            `SELECT id, original_filename, mime_type, size_bytes, created_at
       FROM tutor_documents
       WHERE tutor_profile_id = ?
       ORDER BY id`,
            [row.profile_id]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                application: {
                    id: row.id,
                    status: row.status,
                    submittedAt: row.submitted_at,
                    reviewedAt: row.reviewed_at,
                    decisionReason: row.decision_reason,
                    tutor: {
                        fullName: row.full_name,
                        email: row.email,
                        mobile: row.mobile,
                        headline: row.headline,
                        bio: row.bio || '',
                        hourlyRate: Number(row.hourly_rate),
                        qualifications: parseQualifications(row.qualifications),
                        offerings,
                    },
                    documents: documents.map((doc) => ({
                        id: doc.id,
                        originalFilename: doc.original_filename,
                        mimeType: doc.mime_type,
                        sizeBytes: doc.size_bytes,
                        createdAt: doc.created_at,
                    })),
                },
            },
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/admin/tutor-applications/:id/documents/:documentId/download
router.get(
    '/tutor-applications/:id/documents/:documentId/download',
    async (req, res) => {
        if (!validId(req.params.id) || !validId(req.params.documentId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Provide valid application and document IDs.',
            });
        }

        try {
            const [rows] = await pool.query(
                `SELECT d.original_filename, d.storage_key, d.mime_type
         FROM tutor_verification_applications a
         JOIN tutor_documents d ON d.tutor_profile_id = a.tutor_profile_id
         WHERE a.id = ? AND d.id = ?`,
                [req.params.id, req.params.documentId]
            );

            if (rows.length === 0 || !STORAGE_KEY_PATTERN.test(rows[0].storage_key)) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Document not found for this application.',
                });
            }

            const document = rows[0];

            return res.download(
                document.storage_key,
                document.original_filename,
                {
                    root: DOCUMENT_DIR,
                    dotfiles: 'deny',
                    headers: {
                        'Content-Type': document.mime_type,
                        'X-Content-Type-Options': 'nosniff',
                        'Cache-Control': 'private, no-store',
                    },
                },
                (error) => {
                    if (!error) return;
                    console.error('Admin document download failed:', error);

                    if (res.headersSent) {
                        res.destroy();
                        return;
                    }

                    const missing = error.code === 'ENOENT' || error.status === 404;
                    res.status(missing ? 404 : 500).json({
                        status: 'error',
                        message: missing
                            ? 'The stored document is unavailable.'
                            : 'Unable to download the document.',
                    });
                }
            );
        } catch (error) {
            console.error('Admin document lookup failed:', error);
            return res.status(500).json({
                status: 'error',
                message: 'Unable to download the document.',
            });
        }
    }
);

function httpError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function reviewApplication(decision) {
    return async (req, res, next) => {
        let connection;
        let transactionStarted = false;

        try {
            if (!validId(req.params.id)) {
                throw httpError(400, 'Provide a valid application ID.');
            }

            let reason = null;

            if (decision === 'rejected') {
                const body = req.body;

                if (
                    !body ||
                    typeof body !== 'object' ||
                    Array.isArray(body) ||
                    Object.keys(body).some((key) => key !== 'reason') ||
                    typeof body.reason !== 'string' ||
                    !body.reason.trim() ||
                    body.reason.trim().length > 1000
                ) {
                    throw httpError(
                        400,
                        'Provide a rejection reason of 1 to 1000 characters.'
                    );
                }

                reason = body.reason.trim();
            }

            connection = await pool.getConnection();
            await connection.beginTransaction();
            transactionStarted = true;

            const [found] = await connection.query(
                `SELECT tutor_profile_id
         FROM tutor_verification_applications
         WHERE id = ?`,
                [req.params.id]
            );

            if (found.length === 0) {
                throw httpError(404, 'Application not found.');
            }

            const profileId = found[0].tutor_profile_id;

            // Lock the profile first, then the application (same order as Tutor routes).
            const [profiles] = await connection.query(
                `SELECT id, verification_status
         FROM tutor_profiles
         WHERE id = ?
         FOR UPDATE`,
                [profileId]
            );

            const [applications] = await connection.query(
                `SELECT id, status
         FROM tutor_verification_applications
         WHERE id = ?
         FOR UPDATE`,
                [req.params.id]
            );

            if (profiles.length === 0 || applications.length === 0) {
                throw httpError(404, 'Application not found.');
            }

            if (
                applications[0].status !== 'pending' ||
                profiles[0].verification_status !== 'pending'
            ) {
                throw httpError(
                    409,
                    'This application has already been decided or is no longer pending.'
                );
            }

            const profileStatus =
                decision === 'approved' ? 'verified' : 'rejected';

            await connection.query(
                `UPDATE tutor_verification_applications
         SET status = ?,
             reviewed_by = ?,
             reviewed_at = CURRENT_TIMESTAMP,
             decision_reason = ?
         WHERE id = ?`,
                [decision, req.user.id, reason, req.params.id]
            );

            await connection.query(
                `UPDATE tutor_profiles
         SET verification_status = ?,
             is_verified = ?
         WHERE id = ?`,
                [profileStatus, decision === 'approved', profileId]
            );

            await connection.commit();
            transactionStarted = false;

            return res.status(200).json({
                status: 'success',
                message: `Application ${decision}.`,
                data: {
                    applicationId: Number(req.params.id),
                    applicationStatus: decision,
                    profileStatus,
                },
            });
        } catch (error) {
            if (connection && transactionStarted) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error('Review rollback failed:', rollbackError);
                }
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
    };
}

// POST /api/admin/tutor-applications/:id/approve
router.post(
    '/tutor-applications/:id/approve',
    reviewApplication('approved')
);

// POST /api/admin/tutor-applications/:id/reject  { "reason": "..." }
router.post(
    '/tutor-applications/:id/reject',
    reviewApplication('rejected')
);

module.exports = router;