const bcrypt = require("bcryptjs");
const { Readable } = require("stream");

const User = require("../models/User");
const Session = require("../models/Session");
const LoginHistory = require("../models/LoginHistory");
const cloudinary = require("../config/cloudinaryConfig");
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateVerificationToken,
} = require("../utils/generateToken");
const { getPermissionsForRole, isAdminRole, ROLES } = require("../config/permissions");
const {
  ensureSingleAdmin,
  SINGLE_ADMIN_EMAIL,
  SUPER_ADMIN_EMAIL,
} = require("../config/seedAdmin");
const { recordAuditLog } = require("../utils/auditLogger");
const {
  sendVerificationEmail,
  sendPasswordResetEmail,
} = require("../utils/emailService");

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const getClientIp = (req) =>
  req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
  req.ip ||
  req.socket?.remoteAddress ||
  "Unknown";

const parseUserAgent = (ua = "") => {
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
    ? "Chrome"
    : /Firefox/i.test(ua)
    ? "Firefox"
    : /Safari/i.test(ua)
    ? "Safari"
    : "Unknown";

  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Mac OS X|Macintosh/i.test(ua)
    ? "macOS"
    : /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad/i.test(ua)
    ? "iOS"
    : /Linux/i.test(ua)
    ? "Linux"
    : "Unknown";

  const deviceName = `${browser} on ${os}`;
  return { browser, os, deviceName };
};

const formatAuthUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name || user.fullName,
  fullName: user.fullName || user.name,
  email: user.email,
  profileImage: user.profileImage || "",
  role: user.role,
  status: user.status || (user.isActive ? "active" : "inactive"),
  isActive: user.isActive,
  isEmailVerified: Boolean(user.isEmailVerified),
  phone: user.phone || "",
  jobTitle: user.jobTitle || "",
  department: user.department || "",
  bio: user.bio || "",
  timezone: user.timezone || "UTC",
  language: user.language || "en",
  theme: user.theme || "light",
  notificationPreferences: user.notificationPreferences || {},
  privacySettings: user.privacySettings || {},
  permissions: getPermissionsForRole(user.role),
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

// Set JWT & Refresh Token in HttpOnly cookies
const setAuthCookies = (res, accessToken, refreshToken) => {
  const isProd = process.env.NODE_ENV === "production";
  const sameSiteMode = isProd ? "none" : "lax";

  res.cookie("token", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: sameSiteMode,
    maxAge: 24 * 60 * 60 * 1000,
  });

  if (refreshToken) {
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: sameSiteMode,
      path: "/api/auth",
      maxAge: REFRESH_TTL_MS,
    });
  }
};

const clearAuthCookies = (res) => {
  const isProd = process.env.NODE_ENV === "production";
  const sameSiteMode = isProd ? "none" : "lax";
  res.clearCookie("token", { httpOnly: true, secure: isProd, sameSite: sameSiteMode });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: isProd,
    sameSite: sameSiteMode,
    path: "/api/auth",
  });
};

const createSessionForUser = async (user, req) => {
  const refreshToken = generateRefreshToken();
  const ua = req.headers["user-agent"] || "Unknown";
  const { browser, os, deviceName } = parseUserAgent(ua);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    userAgent: ua,
    ipAddress: getClientIp(req),
    deviceName,
    browser,
    os,
    isValid: true,
    lastUsedAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  const accessToken = generateAccessToken(user._id, user.role, session._id);
  return { accessToken, refreshToken, session };
};

// Upload profile image to Cloudinary
const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "pulseworks-profiles",
        resource_type: "image",
        transformation: [{ width: 500, height: 500, crop: "limit" }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    Readable.from([buffer]).pipe(stream);
  });
};

// Delete profile image from Cloudinary
const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;
  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
};

// POST /api/auth/register
exports.register = async (req, res, next) => {
  let uploadedImage;

  try {
    const rawName = (req.body.name || req.body.fullName || "").trim();
    const { email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const error = new Error("Email already registered");
      error.statusCode = 409;
      throw error;
    }

    // Ensure password is unique across existing accounts
    const existingAccounts = await User.find().select("+password").lean();
    for (const account of existingAccounts) {
      if (account.password && (await bcrypt.compare(password, account.password))) {
        const error = new Error(
          "This password is already in use. Please choose a unique password."
        );
        error.statusCode = 409;
        throw error;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (req.file) {
      uploadedImage = await uploadToCloudinary(req.file.buffer);
    }

    const { raw: verifyToken, hash: verifyTokenHash } = generateVerificationToken();

    const user = await User.create({
      name: rawName,
      fullName: rawName,
      email,
      password: hashedPassword,
      profileImage: uploadedImage ? uploadedImage.secure_url : "",
      profileImagePublicId: uploadedImage ? uploadedImage.public_id : "",
      role: ROLES.USER,
      status: "active",
      isActive: true,
      isEmailVerified: false,
      emailVerificationToken: verifyTokenHash,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    });

    const { accessToken, refreshToken, session } = await createSessionForUser(user, req);
    setAuthCookies(res, accessToken, refreshToken);

    await LoginHistory.create({
      userId: user._id,
      email: user.email,
      status: "success",
      sessionId: session._id,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"] || "Unknown",
      deviceName: parseUserAgent(req.headers["user-agent"] || "").deviceName,
    });

    await recordAuditLog({
      req,
      actor: user,
      action: "USER_REGISTERED",
      resourceType: "User",
      resourceId: user._id,
      details: { email: user.email },
    });

    sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: verifyToken,
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token: accessToken,
      refreshToken,
      user: formatAuthUser(user),
    });
  } catch (error) {
    if (uploadedImage) {
      try {
        await deleteCloudinaryImage(uploadedImage.public_id);
      } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError.message);
      }
    }

    if (error.code === 11000) {
      error.statusCode = 409;
      error.message = "Email already registered";
    }

    next(error);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ipAddress = getClientIp(req);
    const ua = req.headers["user-agent"] || "Unknown";
    const { deviceName } = parseUserAgent(ua);

    if (email === SINGLE_ADMIN_EMAIL || email === SUPER_ADMIN_EMAIL) {
      await ensureSingleAdmin();
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      await LoginHistory.create({
        email,
        status: "failed",
        failureReason: "Account not found",
        ipAddress,
        userAgent: ua,
        deviceName,
      });
      const error = new Error("Invalid email or password");
      error.statusCode = 401;
      throw error;
    }

    if (user.status === "suspended") {
      await LoginHistory.create({
        userId: user._id,
        email,
        status: "blocked",
        failureReason: "Account suspended",
        ipAddress,
        userAgent: ua,
        deviceName,
      });
      const error = new Error(
        user.suspendedReason
          ? `Your account has been suspended: ${user.suspendedReason}`
          : "Your account has been suspended."
      );
      error.statusCode = 403;
      throw error;
    }

    if (user.isActive === false || user.status === "inactive") {
      await LoginHistory.create({
        userId: user._id,
        email,
        status: "blocked",
        failureReason: "Account deactivated",
        ipAddress,
        userAgent: ua,
        deviceName,
      });
      const error = new Error("Your account has been deactivated.");
      error.statusCode = 403;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      await LoginHistory.create({
        userId: user._id,
        email,
        status: "failed",
        failureReason: "Incorrect password",
        ipAddress,
        userAgent: ua,
        deviceName,
      });
      const error = new Error("Invalid email or password");
      error.statusCode = 401;
      throw error;
    }

    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();
    await user.save();

    const { accessToken, refreshToken, session } = await createSessionForUser(user, req);
    setAuthCookies(res, accessToken, refreshToken);

    await LoginHistory.create({
      userId: user._id,
      email: user.email,
      status: "success",
      sessionId: session._id,
      ipAddress,
      userAgent: ua,
      deviceName,
    });

    await recordAuditLog({
      req,
      actor: user,
      action: "USER_LOGIN",
      resourceType: "Session",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: accessToken,
      refreshToken,
      user: formatAuthUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/refresh
exports.refresh = async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingToken) {
      const error = new Error("Refresh token is required.");
      error.statusCode = 401;
      throw error;
    }

    const tokenHash = hashToken(incomingToken);
    const session = await Session.findOne({
      refreshTokenHash: tokenHash,
      isValid: true,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      clearAuthCookies(res);
      const error = new Error("Invalid or expired refresh token.");
      error.statusCode = 401;
      throw error;
    }

    const user = await User.findById(session.userId);
    if (!user || !user.isActive || user.status === "suspended") {
      session.isValid = false;
      await session.save();
      clearAuthCookies(res);
      const error = new Error("User account is inactive or unavailable.");
      error.statusCode = 403;
      throw error;
    }

    // Rotate refresh token
    const newRefreshToken = generateRefreshToken();
    session.refreshTokenHash = hashToken(newRefreshToken);
    session.lastUsedAt = new Date();
    session.expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    await session.save();

    const accessToken = generateAccessToken(user._id, user.role, session._id);
    setAuthCookies(res, accessToken, newRefreshToken);

    res.status(200).json({
      success: true,
      token: accessToken,
      refreshToken: newRefreshToken,
      user: formatAuthUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: formatAuthUser(req.user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout
exports.logout = async (req, res, next) => {
  try {
    const incomingRefresh = req.cookies?.refreshToken || req.body?.refreshToken;
    let sessionDoc = null;
    if (incomingRefresh) {
      sessionDoc = await Session.findOneAndUpdate(
        { refreshTokenHash: hashToken(incomingRefresh) },
        { $set: { isValid: false } },
        { new: true }
      );
    }

    if (sessionDoc) {
      await LoginHistory.findOneAndUpdate(
        { sessionId: sessionDoc._id },
        { $set: { logoutAt: new Date() } }
      );
      const actor = await User.findById(sessionDoc.userId);
      if (actor) {
        await recordAuditLog({
          req,
          actor,
          action: "USER_LOGOUT",
          resourceType: "Session",
          resourceId: sessionDoc._id,
        });
      }
    }

    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout-all
exports.logoutAll = async (req, res, next) => {
  try {
    await Session.updateMany(
      { userId: req.user._id, isValid: true },
      { $set: { isValid: false } }
    );
    clearAuthCookies(res);

    await recordAuditLog({
      req,
      action: "LOGOUT_ALL_SESSIONS",
      resourceType: "Session",
      resourceId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Logged out from all devices.",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/verify-email
exports.verifyEmail = async (req, res, next) => {
  try {
    const rawToken = req.body?.token || req.params?.token;
    if (!rawToken) {
      const error = new Error("Verification token is required.");
      error.statusCode = 400;
      throw error;
    }

    const tokenHash = hashToken(rawToken);
    const user = await User.findOne({
      emailVerificationToken: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select("+emailVerificationToken +emailVerificationExpires");

    if (!user) {
      const error = new Error("Invalid or expired verification token.");
      error.statusCode = 400;
      throw error;
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    await recordAuditLog({
      req,
      actor: user,
      action: "EMAIL_VERIFIED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      user: formatAuthUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/resend-verification
exports.resendVerification = async (req, res, next) => {
  try {
    if (req.user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: "Your email is already verified.",
      });
    }

    const { raw, hash } = generateVerificationToken();
    req.user.emailVerificationToken = hash;
    req.user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await req.user.save();

    await sendVerificationEmail({
      to: req.user.email,
      name: req.user.name,
      token: raw,
    });

    res.status(200).json({
      success: true,
      message: "Verification email sent.",
      ...(process.env.NODE_ENV !== "production" ? { devToken: raw } : {}),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return generic success message to prevent email enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If an account with that email exists, a password reset link has been sent.",
      });
    }

    const { raw, hash } = generateVerificationToken();
    user.passwordResetToken = hash;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token: raw,
    });

    await recordAuditLog({
      req,
      actor: user,
      action: "PASSWORD_RESET_REQUESTED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message:
        "If an account with that email exists, a password reset link has been sent.",
      ...(process.env.NODE_ENV !== "production" ? { devResetToken: raw } : {}),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const tokenHash = hashToken(token);

    const user = await User.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetToken +passwordResetExpires");

    if (!user) {
      const error = new Error("Invalid or expired password reset token.");
      error.statusCode = 400;
      throw error;
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Revoke all active sessions on password reset
    await Session.updateMany(
      { userId: user._id, isValid: true },
      { $set: { isValid: false } }
    );

    await recordAuditLog({
      req,
      actor: user,
      action: "PASSWORD_RESET_COMPLETED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const allowedFields = [
      "name",
      "phone",
      "jobTitle",
      "department",
      "bio",
      "timezone",
      "language",
      "theme",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
        if (field === "name") {
          user.fullName = req.body[field];
        }
      }
    }

    if (req.body.notificationPreferences) {
      user.notificationPreferences = {
        ...(user.notificationPreferences?.toObject?.() ||
          user.notificationPreferences ||
          {}),
        ...req.body.notificationPreferences,
      };
    }

    if (req.body.privacySettings) {
      user.privacySettings = {
        ...(user.privacySettings?.toObject?.() || user.privacySettings || {}),
        ...req.body.privacySettings,
      };
    }

    await user.save();

    await recordAuditLog({
      req,
      action: "PROFILE_UPDATED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: formatAuthUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/profile/avatar
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Profile image is required.");
      error.statusCode = 400;
      throw error;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const uploaded = await uploadToCloudinary(req.file.buffer);
    const oldPublicId = user.profileImagePublicId;

    user.profileImage = uploaded.secure_url;
    user.profileImagePublicId = uploaded.public_id;
    await user.save();

    if (oldPublicId) {
      deleteCloudinaryImage(oldPublicId).catch(() => {});
    }

    await recordAuditLog({
      req,
      action: "AVATAR_UPDATED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Profile picture updated.",
      user: formatAuthUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      const error = new Error("Current password is incorrect.");
      error.statusCode = 401;
      throw error;
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    // Invalidate other sessions while keeping current session active
    const filter = { userId: user._id, isValid: true };
    if (req.sessionId) {
      filter._id = { $ne: req.sessionId };
    }
    await Session.updateMany(filter, { $set: { isValid: false } });

    await recordAuditLog({
      req,
      action: "PASSWORD_CHANGED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/auth/account
exports.deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error = new Error("Password is incorrect.");
      error.statusCode = 401;
      throw error;
    }

    if (user.role === ROLES.SUPER_ADMIN) {
      const activeSuperAdmins = await User.countDocuments({
        role: ROLES.SUPER_ADMIN,
        isActive: true,
      });
      if (activeSuperAdmins <= 1) {
        const error = new Error("Cannot delete the last active Super Admin.");
        error.statusCode = 400;
        throw error;
      }
    }

    if (user.profileImagePublicId) {
      deleteCloudinaryImage(user.profileImagePublicId).catch(() => {});
    }

    await Session.deleteMany({ userId: user._id });
    await user.deleteOne();
    clearAuthCookies(res);

    await recordAuditLog({
      req,
      actor: user,
      action: "ACCOUNT_DELETED",
      resourceType: "User",
      resourceId: user._id,
    });

    res.status(200).json({
      success: true,
      message: "Your account has been permanently deleted.",
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/sessions
exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({
      userId: req.user._id,
      isValid: true,
      expiresAt: { $gt: new Date() },
    })
      .select("-refreshTokenHash")
      .sort({ lastUsedAt: -1 })
      .lean();

    const formatted = sessions.map((s) => ({
      ...s,
      isCurrent: req.sessionId ? String(s._id) === String(req.sessionId) : false,
    }));

    res.status(200).json({
      success: true,
      sessions: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/auth/sessions/:sessionId
exports.revokeSession = async (req, res, next) => {
  try {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.sessionId, userId: req.user._id },
      { $set: { isValid: false } },
      { new: true }
    );

    if (!session) {
      const error = new Error("Session not found.");
      error.statusCode = 404;
      throw error;
    }

    await recordAuditLog({
      req,
      action: "SESSION_REVOKED",
      resourceType: "Session",
      resourceId: session._id,
    });

    res.status(200).json({
      success: true,
      message: "Session revoked.",
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/login-history
exports.getLoginHistory = async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const history = await LoginHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    next(error);
  }
};
