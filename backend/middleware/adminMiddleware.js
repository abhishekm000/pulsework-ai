const {
  ROLES,
  hasPermission,
  isAdminRole,
  normalizeRole,
} = require("../config/permissions");

const adminOnly = (req, _res, next) => {
  if (!req.user || !isAdminRole(req.user.role)) {
    const error = new Error("Access denied. Admin privileges required.");
    error.statusCode = 403;
    return next(error);
  }

  next();
};

const superAdminOnly = (req, _res, next) => {
  if (!req.user || normalizeRole(req.user.role) !== ROLES.SUPER_ADMIN) {
    const error = new Error("Access denied. Super Admin privileges required.");
    error.statusCode = 403;
    return next(error);
  }

  next();
};

const requireRole = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
  return (req, _res, next) => {
    if (!req.user || !normalizedAllowed.includes(normalizeRole(req.user.role))) {
      const error = new Error("Access denied. Insufficient role privileges.");
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};

const requirePermission = (...requiredPermissions) => {
  return (req, _res, next) => {
    if (!req.user) {
      const error = new Error("Authentication required.");
      error.statusCode = 401;
      return next(error);
    }

    const allowed = requiredPermissions.every((perm) =>
      hasPermission(req.user.role, perm)
    );
    if (!allowed) {
      const error = new Error(
        "Access denied. Missing required permission."
      );
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};

module.exports = {
  adminOnly,
  superAdminOnly,
  requireRole,
  requirePermission,
};
