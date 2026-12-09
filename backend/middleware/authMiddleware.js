const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getPermissionsForRole, normalizeRole } = require("../config/permissions");

const protect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      const error = new Error("Authentication token is required.");
      error.statusCode = 401;
      throw error;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "pulseworks-api",
      audience: "pulseworks-client",
    });

    const user = await User.findById(decoded.id);

    if (!user) {
      const error = new Error("User account not found.");
      error.statusCode = 401;
      throw error;
    }

    if (user.status === "suspended") {
      const error = new Error(
        user.suspendedReason
          ? `Your account has been suspended: ${user.suspendedReason}`
          : "Your account has been suspended."
      );
      error.statusCode = 403;
      throw error;
    }

    if (!user.isActive || user.status === "inactive") {
      const error = new Error("Your account has been deactivated.");
      error.statusCode = 403;
      throw error;
    }

    req.user = user;
    req.userRole = normalizeRole(user.role);
    req.permissions = getPermissionsForRole(req.userRole);
    req.sessionId = decoded.sid || null;

    // Best-effort lastActiveAt update without blocking request
    User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } }).catch(
      () => {}
    );

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      error.statusCode = 401;
      error.message = "Invalid or expired token.";
    }

    next(error);
  }
};

module.exports = { protect };
