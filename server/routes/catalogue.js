const express = require('express');
const pool = require('../config/db');
 
const router = express.Router();
 
// GET /api/catalogue
// The subjects and levels for dropdowns. Hidden ones are left out.
// No login needed, because the register page also shows the levels.
router.get('/', async (req, res, next) => {
    try {
        const [subjects] = await pool.query(
            'SELECT id, name FROM subjects WHERE is_active = TRUE ORDER BY name'
        );
        const [levels] = await pool.query(
            'SELECT id, name FROM academic_levels WHERE is_active = TRUE ORDER BY name'
        );
 
        return res.status(200).json({
            status: 'success',
            data: { subjects, levels },
        });
    } catch (error) {
        next(error);
    }
});
 
module.exports = router;
 