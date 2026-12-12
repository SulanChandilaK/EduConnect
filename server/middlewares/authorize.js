// Usage: router.use(authorize('tutor'))  or  authorize('tutor', 'admin')
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      status: 'error',
      message: `This operation is available to ${allowedRoles.join(' or ')} accounts only.`,
    });
  }

  next();
};

module.exports = { authorize };
