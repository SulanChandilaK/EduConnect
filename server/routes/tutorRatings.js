const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');
 
const router = express.Router();
 
// GET /api/tutors/me/rating-trend  (tutor only)
// The logged-in tutor's overall rating, review count and average rating per month.
router.get('/me/rating-trend', authenticate, authorize('tutor'), async (req, res, next) => {
    try {
        // 1. Find this tutor's profile. The id comes from the token, so a tutor
        //    can only ever see their own numbers.
        const [profiles] = await pool.query(
            'SELECT id FROM tutor_profiles WHERE user_id = ?',
            [req.user.id]
        );
 
        if (profiles.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Tutor profile not found. Please contact the project team.',
            });
        }
 
        const profileId = profiles[0].id;
 
        // 2. Overall rating, rounded the same way as in the tutor search
        const [totals] = await pool.query(
            `SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
       FROM reviews
       WHERE tutor_profile_id = ?`,
            [profileId]
        );
 
        // 3. One row per month, oldest first. CONVERT_TZ changes the saved time to
        //    Sri Lanka time, so a review just after midnight lands in the right month.
        const [monthRows] = await pool.query(
            `SELECT DATE_FORMAT(CONVERT_TZ(created_at, @@session.time_zone, '+05:30'), '%Y-%m') AS review_month,
              ROUND(AVG(rating), 1) AS avg_rating,
              COUNT(*) AS review_count
       FROM reviews
       WHERE tutor_profile_id = ?
       GROUP BY review_month
       ORDER BY review_month`,
            [profileId]
        );
 
        return res.status(200).json({
            status: 'success',
            data: {
                rating: Number(totals[0].avg_rating || 0), // 0 means no reviews yet
                reviewCount: Number(totals[0].review_count),
                months: monthRows.map((row) => ({
                    month: row.review_month, // "2026-12"
                    average: Number(row.avg_rating),
                    count: Number(row.review_count),
                })),
            },
        });
    } catch (error) {
        next(error);
    }
});
 
module.exports = router;
 