const adminOnly = (req, res, next) => {
  const role = req.user?.role?.toLowerCase();
  if (!req.user || role !== "admin") {
    const error = new Error("Access denied. Admin privileges required.");
    error.statusCode = 403;
    return next(error);
  }

  next();
};

module.exports = { adminOnly };
