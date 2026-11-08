const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication token is missing',
      });
    }

    // Check if token has been blacklisted on logout
    const [blacklisted] = await pool.query(
      'SELECT id FROM token_blacklist WHERE token = ?',
      [token]
    );

    if (blacklisted.length > 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Token has been revoked. Please log in again.',
      });
    }

    const secret = process.env.JWT_SECRET || 'secret';
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or expired authentication token',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, email, role, mobile, academic_level, status, created_at FROM users WHERE id = ?',
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'User no longer exists',
      });
    }

    const user = rows[0];

    if (user.status === 'suspended') {
      return res.status(403).json({
        status: 'error',
        message: 'Account is suspended. Please contact administration.',
      });
    }

    req.user = user;
    req.token = token;
    req.tokenExp = decoded.exp;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authenticate,
};
