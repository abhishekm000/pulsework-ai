const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Task = require("../models/Task");
const TaskLog = require("../models/TaskLog");
const AuditLog = require("../models/AuditLog");
const Session = require("../models/Session");
const LoginHistory = require("../models/LoginHistory");
const { ROLES, normalizeRole } = require("../config/permissions");
const { recordAuditLog } = require("../utils/auditLogger");

const safeUser = (user) => ({
  _id: user._id,
  name: user.name || user.fullName,
  fullName: user.fullName || user.name,
  email: user.email,
  role: user.role,
  status: user.status || (user.isActive ? "active" : "inactive"),
  isActive: user.isActive,
  isEmailVerified: Boolean(user.isEmailVerified),
  suspendedReason: user.suspendedReason || "",
  profileImage: user.profileImage || "",
  jobTitle: user.jobTitle || "",
  department: user.department || "",
  assignedAdmin: user.assignedAdmin || null,
  lastLoginAt: user.lastLoginAt || null,
  lastActiveAt: user.lastActiveAt || null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const validateUserId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }
};

// GET /api/admin/users
const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const search = (req.query.search || "").trim();
    const { role, status } = req.query;

    const filter = {};

    // Admins see non-super_admin users (or users assigned to them / normal users)
    if (normalizeRole(req.user.role) === ROLES.ADMIN) {
      filter.role = { $ne: ROLES.SUPER_ADMIN };
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(escapedSearch, "i");
      filter.$or = [
        { name: searchRegex },
        { fullName: searchRegex },
        { email: searchRegex },
        { department: searchRegex },
      ];
    }

    if (role) {
      const canonicalRole = normalizeRole(role);
      if (![ROLES.USER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(canonicalRole)) {
        const error = new Error("Invalid role filter.");
        error.statusCode = 400;
        throw error;
      }
      filter.role = canonicalRole;
    }

    if (status === "active") {
      filter.isActive = true;
      filter.status = "active";
    } else if (status === "inactive") {
      filter.status = "inactive";
    } else if (status === "suspended") {
      filter.status = "suspended";
    } else if (status && status !== "all") {
      const error = new Error("Invalid status filter.");
      error.statusCode = 400;
      throw error;
    }

    const totalUsers = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    res.status(200).json({
      success: true,
      users: users.map(safeUser),
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalUsers,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users/:id
const getUserById = async (req, res, next) => {
  try {
    validateUserId(req.params.id);

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    if (
      normalizeRole(req.user.role) !== ROLES.SUPER_ADMIN &&
      normalizeRole(user.role) === ROLES.SUPER_ADMIN
    ) {
      const error = new Error("Access denied. Cannot view Super Admin profile.");
      error.statusCode = 403;
      throw error;
    }

    const recentLogins = await LoginHistory.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      user: safeUser(user),
      recentLogins,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/users
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, jobTitle, department } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      const error = new Error("Name, email and password are required.");
      error.statusCode = 400;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      const error = new Error("Please provide a valid email.");
      error.statusCode = 400;
      throw error;
    }

    if (name.trim().length < 2 || name.trim().length > 50) {
      const error = new Error("Name must contain between 2 and 50 characters.");
      error.statusCode = 400;
      throw error;
    }

    if (password.length < 8) {
      const error = new Error("Password must contain at least 8 characters.");
      error.statusCode = 400;
      throw error;
    }

    const targetRole = ROLES.USER;
    if (role && normalizeRole(role) !== ROLES.USER) {
      const error = new Error(
        "Only a single Admin account is permitted. New accounts must be employees (user)."
      );
      error.statusCode = 403;
      throw error;
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      const error = new Error("Email already exists.");
      error.statusCode = 409;
      throw error;
    }

    const existingAccounts = await User.find().select("+password").lean();
    for (const acc of existingAccounts) {
      if (acc.password && (await bcrypt.compare(password, acc.password))) {
        const error = new Error(
          "This password is already in use. Please choose a unique password."
        );
        error.statusCode = 409;
        throw error;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      fullName: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: targetRole,
      jobTitle: jobTitle ? String(jobTitle).trim() : "",
      department: department ? String(department).trim() : "",
      assignedAdmin:
        normalizeRole(req.user.role) === ROLES.ADMIN ? req.user._id : null,
      status: "active",
      isActive: true,
      isEmailVerified: true,
    });

    await recordAuditLog({
      req,
      action: "ADMIN_USER_CREATED",
      resourceType: "User",
      resourceId: user._id,
      details: { email: user.email, role: user.role },
    });

    res.status(201).json({
      success: true,
      message: "User created successfully.",
      user: safeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      error.statusCode = 409;
      error.message = "Email already exists.";
    }
    next(error);
  }
};

// PUT /api/admin/users/:id
const updateUser = async (req, res, next) => {
  try {
    validateUserId(req.params.id);

    const user = await User.findById(req.params.id);
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const actorIsSuperAdmin = normalizeRole(req.user.role) === ROLES.SUPER_ADMIN;
    if (!actorIsSuperAdmin && normalizeRole(user.role) !== ROLES.USER) {
      const error = new Error(
        "Only a Super Admin can modify Admin or Super Admin accounts."
      );
      error.statusCode = 403;
      throw error;
    }

    const { name, email, password, role, jobTitle, department, assignedAdmin } =
      req.body;

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 50
      ) {
        const error = new Error("Invalid name.");
        error.statusCode = 400;
        throw error;
      }
      user.name = name.trim();
      user.fullName = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string") {
        const error = new Error("Invalid email.");
        error.statusCode = 400;
        throw error;
      }
      const normalizedEmail = email.trim().toLowerCase();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(normalizedEmail)) {
        const error = new Error("Please provide a valid email.");
        error.statusCode = 400;
        throw error;
      }
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existingUser) {
        const error = new Error("Email already exists.");
        error.statusCode = 409;
        throw error;
      }
      user.email = normalizedEmail;
    }

    if (password !== undefined && password !== "") {
      if (typeof password !== "string" || password.length < 8) {
        const error = new Error("Password must contain at least 8 characters.");
        error.statusCode = 400;
        throw error;
      }
      user.password = await bcrypt.hash(password, 10);
    }

    if (jobTitle !== undefined) user.jobTitle = String(jobTitle).trim();
    if (department !== undefined) user.department = String(department).trim();
    if (assignedAdmin !== undefined) user.assignedAdmin = assignedAdmin || null;

    if (role !== undefined) {
      const targetRole = normalizeRole(role);
      if (![ROLES.USER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(targetRole)) {
        const error = new Error("Invalid role.");
        error.statusCode = 400;
        throw error;
      }

      if (!actorIsSuperAdmin && targetRole !== ROLES.USER) {
        const error = new Error(
          "Only a Super Admin can assign Admin or Super Admin roles."
        );
        error.statusCode = 403;
        throw error;
      }

      const isSelf = user._id.toString() === req.user._id.toString();
      if (isSelf && targetRole !== normalizeRole(user.role)) {
        const error = new Error("You cannot demote your own role.");
        error.statusCode = 400;
        throw error;
      }

      if (
        user.role === ROLES.SUPER_ADMIN &&
        targetRole !== ROLES.SUPER_ADMIN &&
        user.isActive
      ) {
        const activeSuperAdmins = await User.countDocuments({
          role: ROLES.SUPER_ADMIN,
          isActive: true,
        });
        if (activeSuperAdmins <= 1) {
          const error = new Error("Cannot demote the last active Super Admin.");
          error.statusCode = 400;
          throw error;
        }
      }

      user.role = targetRole;
    }

    await user.save();

    await recordAuditLog({
      req,
      action: "ADMIN_USER_UPDATED",
      resourceType: "User",
      resourceId: user._id,
      details: { updatedFields: Object.keys(req.body) },
    });

    res.status(200).json({
      success: true,
      message: "User updated successfully.",
      user: safeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      error.statusCode = 409;
      error.message = "Email already exists.";
    }
    next(error);
  }
};

// DELETE /api/admin/users/:id
const deleteUser = async (req, res, next) => {
  try {
    validateUserId(req.params.id);

    const user = await User.findById(req.params.id);
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const actorIsSuperAdmin = normalizeRole(req.user.role) === ROLES.SUPER_ADMIN;
    if (!actorIsSuperAdmin && normalizeRole(user.role) !== ROLES.USER) {
      const error = new Error(
        "Only a Super Admin can delete Admin or Super Admin accounts."
      );
      error.statusCode = 403;
      throw error;
    }

    const isSelf = user._id.toString() === req.user._id.toString();
    if (isSelf) {
      const error = new Error(
        "You cannot delete your own account from user management."
      );
      error.statusCode = 400;
      throw error;
    }

    if (user.role === ROLES.SUPER_ADMIN && user.isActive) {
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

    await Session.deleteMany({ userId: user._id });
    await user.deleteOne();

    await recordAuditLog({
      req,
      action: "ADMIN_USER_DELETED",
      resourceType: "User",
      resourceId: user._id,
      details: { email: user.email },
    });

    res.status(200).json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    validateUserId(req.params.id);

    const { isActive, status, suspendedReason } = req.body;

    let targetStatus = status;
    if (targetStatus === undefined && typeof isActive === "boolean") {
      targetStatus = isActive ? "active" : "inactive";
    }

    if (!["active", "inactive", "suspended"].includes(targetStatus)) {
      const error = new Error(
        "Status must be active, inactive, or suspended (or provide isActive boolean)."
      );
      error.statusCode = 400;
      throw error;
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      const error = new Error("User not found.");
      error.statusCode = 404;
      throw error;
    }

    const actorIsSuperAdmin = normalizeRole(req.user.role) === ROLES.SUPER_ADMIN;
    if (!actorIsSuperAdmin && normalizeRole(user.role) !== ROLES.USER) {
      const error = new Error(
        "Only a Super Admin can change status of Admin or Super Admin accounts."
      );
      error.statusCode = 403;
      throw error;
    }

    const isSelf = user._id.toString() === req.user._id.toString();
    if (isSelf && targetStatus !== "active") {
      const error = new Error("You cannot deactivate or suspend your own account.");
      error.statusCode = 400;
      throw error;
    }

    if (
      user.role === ROLES.SUPER_ADMIN &&
      user.isActive &&
      targetStatus !== "active"
    ) {
      const activeSuperAdmins = await User.countDocuments({
        role: ROLES.SUPER_ADMIN,
        isActive: true,
      });
      if (activeSuperAdmins <= 1) {
        const error = new Error(
          "Cannot deactivate or suspend the last active Super Admin."
        );
        error.statusCode = 400;
        throw error;
      }
    }

    user.status = targetStatus;
    user.isActive = targetStatus === "active";
    user.suspendedReason =
      targetStatus === "suspended" ? String(suspendedReason || "").trim() : "";
    await user.save();

    if (targetStatus !== "active") {
      await Session.updateMany(
        { userId: user._id, isValid: true },
        { $set: { isValid: false } }
      );
    }

    await recordAuditLog({
      req,
      action: "ADMIN_USER_STATUS_CHANGED",
      resourceType: "User",
      resourceId: user._id,
      details: { status: targetStatus, suspendedReason: user.suspendedReason },
    });

    res.status(200).json({
      success: true,
      message: `User status updated to ${targetStatus}.`,
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users/overview
const getAdminOverview = async (_req, res, next) => {
  try {
    const now = new Date();
    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      totalTasks,
      completedTasks,
      inProgressTasks,
      overdueTasks,
      recentLogins,
      recentTaskLogs,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.USER }),
      User.countDocuments({ role: ROLES.USER, isActive: true, status: "active" }),
      User.countDocuments({ role: ROLES.USER, $or: [{ isActive: false }, { status: { $ne: "active" } }] }),
      Task.countDocuments(),
      Task.countDocuments({ status: "Completed" }),
      Task.countDocuments({ status: "In Progress" }),
      Task.countDocuments({ status: { $ne: "Completed" }, dueDate: { $lt: now } }),
      LoginHistory.find().sort({ createdAt: -1 }).limit(10).lean(),
      TaskLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    res.status(200).json({
      success: true,
      overview: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees,
        totalTasks,
        completedTasks,
        inProgressTasks,
        pendingTasks: totalTasks - completedTasks,
        overdueTasks,
      },
      recentLogins,
      recentTaskLogs,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users/logs/audit
const getAuditLogs = async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const [auditLogs, loginHistory] = await Promise.all([
      AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean(),
      LoginHistory.find().sort({ createdAt: -1 }).limit(limit).lean(),
    ]);

    res.status(200).json({
      success: true,
      auditLogs,
      loginHistory,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users/logs/tasks
const getTaskLogs = async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const taskLogs = await TaskLog.find().sort({ createdAt: -1 }).limit(limit).lean();

    res.status(200).json({
      success: true,
      taskLogs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  getAdminOverview,
  getAuditLogs,
  getTaskLogs,
};
