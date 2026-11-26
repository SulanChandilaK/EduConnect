const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      status: 'error',
      message: 'This operation is available to administrators only.',
    });
  }

  next();
};

module.exports = { requireAdmin };