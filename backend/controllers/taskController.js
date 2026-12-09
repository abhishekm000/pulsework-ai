const Task = require("../models/Task");
const Team = require("../models/Team");
const TaskLog = require("../models/TaskLog");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { pickAllowedFields } = require("../middleware/sanitizeMiddleware");
const { isAdminRole } = require("../config/permissions");
const { recordAuditLog } = require("../utils/auditLogger");
const { emitTaskEvent, emitToUser } = require("../services/socketService");

const ALLOWED_TASK_FIELDS = [
  "title",
  "description",
  "assignedTo",
  "assignedUserId",
  "priority",
  "dueDate",
  "status",
  "tags",
  "completionPercentage",
  "projectId",
  "subtasks",
  "isRecurring",
  "recurrenceInterval",
];

const isTaskOwnedByUser = async (task, user) => {
  if (!task || !user) return false;
  const uid = String(user._id);
  if (task.assignedUserId && String(task.assignedUserId) === uid) return true;
  if (task.createdBy && String(task.createdBy) === uid) return true;
  if (task.teamId) {
    const isTeamMember = await Team.exists({ _id: task.teamId, members: user._id });
    if (isTeamMember) return true;
  }
  const assignee = String(task.assignedTo || "").trim().toLowerCase();
  const userEmail = String(user.email || "").trim().toLowerCase();
  const userName = String(user.name || user.fullName || "").trim().toLowerCase();
  return Boolean(
    assignee && ((userEmail && assignee === userEmail) || (userName && assignee === userName))
  );
};

const writeTaskLog = async ({ req, task, action, details = {} }) => {
  try {
    await TaskLog.create({
      taskId: task._id,
      taskTitle: task.title,
      actorId: req.user._id,
      actorName: req.user.name || req.user.fullName || req.user.email,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action,
      targetUser: task.assignedTo || "",
      details,
    });
  } catch (err) {
    console.error("TaskLog write failed:", err.message);
  }
};

// GET /api/tasks - Admin sees all tasks; Employee sees only their own/assigned tasks
const getTasks = async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    let filter = {};

    if (!admin) {
      const memberTeams = await Team.find({ members: req.user._id }).select("_id").lean();
      const teamIds = memberTeams.map((t) => t._id);
      const orClauses = [
        { assignedUserId: req.user._id },
        { createdBy: req.user._id },
      ];
      if (teamIds.length > 0) {
        orClauses.push({ teamId: { $in: teamIds } });
      }
      if (req.user.email) {
        orClauses.push({ assignedTo: new RegExp(`^${req.user.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
      }
      if (req.user.name) {
        orClauses.push({ assignedTo: new RegExp(`^${req.user.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
      }
      filter = { $or: orClauses };
    }

    const tasks = await Task.find(filter)
      .populate("createdBy", "name email role")
      .populate("assignedUserId", "name email")
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isAdminRole(req.user.role) && !(await isTaskOwnedByUser(task, req.user))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view your own tasks.",
      });
    }

    return res.json(task);
  } catch (error) {
    return next(error);
  }
};

// POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body, ALLOWED_TASK_FIELDS);
    const admin = isAdminRole(req.user.role);

    if (admin) {
      let targetUser = null;
      if (payload.assignedUserId) {
        targetUser = await User.findById(payload.assignedUserId);
      } else if (payload.assignedTo) {
        const needle = payload.assignedTo.trim();
        targetUser = await User.findOne({
          $or: [
            { email: needle.toLowerCase() },
            { name: new RegExp(`^${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
          ],
        });
      }

      if (targetUser) {
        payload.assignedUserId = targetUser._id;
        payload.assignedTo = targetUser.name || targetUser.email;
      }
      payload.createdBy = req.user._id;
      payload.createdByRole = "admin";
    } else {
      // Employee can only create tasks for themselves
      payload.assignedUserId = req.user._id;
      payload.assignedTo = req.user.name || req.user.fullName || req.user.email;
      payload.createdBy = req.user._id;
      payload.createdByRole = "user";
    }

    const task = new Task(payload);
    const savedTask = await task.save();

    await writeTaskLog({
      req,
      task: savedTask,
      action: "CREATED",
      details: {
        priority: savedTask.priority,
        status: savedTask.status,
        dueDate: savedTask.dueDate,
      },
    });

    await recordAuditLog({
      req,
      action: "TASK_CREATED",
      resourceType: "Task",
      resourceId: savedTask._id,
      details: { title: savedTask.title, assignedTo: savedTask.assignedTo },
    });

    // Notify assigned employee when admin assigns a task
    if (
      admin &&
      savedTask.assignedUserId &&
      String(savedTask.assignedUserId) !== String(req.user._id)
    ) {
      const notif = await Notification.create({
        userId: savedTask.assignedUserId,
        type: "task_assigned",
        title: "New Task Assigned",
        message: `Admin assigned you the task "${savedTask.title}" (Priority: ${savedTask.priority}).`,
        relatedTaskId: savedTask._id,
      }).catch(() => null);
      if (notif) {
        emitToUser(savedTask.assignedUserId, "notification:new", notif);
      }
    }

    emitTaskEvent("task:created", savedTask);
    res.status(201).json(savedTask);
  } catch (error) {
    next(error);
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    const admin = isAdminRole(req.user.role);
    if (!admin && !(await isTaskOwnedByUser(existingTask, req.user))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only update your own or assigned tasks.",
      });
    }

    const updates = pickAllowedFields(req.body, ALLOWED_TASK_FIELDS);
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "No valid task fields provided for update" });
    }

    // Employees cannot reassign tasks; on admin-created tasks they can only update status/subtasks/completion
    if (!admin) {
      delete updates.assignedTo;
      delete updates.assignedUserId;
      if (
        existingTask.createdByRole === "admin" ||
        existingTask.createdByRole === "super_admin"
      ) {
        const allowedForEmployee = ["status", "completionPercentage", "subtasks"];
        for (const key of Object.keys(updates)) {
          if (!allowedForEmployee.includes(key)) {
            delete updates[key];
          }
        }
      }
    } else if (updates.assignedUserId || updates.assignedTo) {
      const targetUser = updates.assignedUserId
        ? await User.findById(updates.assignedUserId)
        : await User.findOne({
            $or: [
              { email: String(updates.assignedTo).trim().toLowerCase() },
              {
                name: new RegExp(
                  `^${String(updates.assignedTo).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                  "i"
                ),
              },
            ],
          });
      if (targetUser) {
        updates.assignedUserId = targetUser._id;
        updates.assignedTo = targetUser.name || targetUser.email;
      }
    }

    if (updates.status === "Completed") {
      updates.completionPercentage = 100;
    }

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    const action =
      updates.status && updates.status !== existingTask.status
        ? "STATUS_CHANGED"
        : "UPDATED";

    await writeTaskLog({
      req,
      task: updatedTask,
      action,
      details: {
        previousStatus: existingTask.status,
        newStatus: updatedTask.status,
        updatedFields: Object.keys(updates),
      },
    });

    await recordAuditLog({
      req,
      action: "TASK_UPDATED",
      resourceType: "Task",
      resourceId: updatedTask._id,
      details: { title: updatedTask.title, updatedFields: Object.keys(updates) },
    });

    emitTaskEvent("task:updated", updatedTask);
    return res.json(updatedTask);
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    const admin = isAdminRole(req.user.role);
    if (!admin) {
      // Employee can delete ONLY self-created tasks, NOT admin-created tasks and NOT other employees' tasks
      const isCreator =
        existingTask.createdBy &&
        String(existingTask.createdBy) === String(req.user._id);
      const isAdminCreated =
        existingTask.createdByRole === "admin" ||
        existingTask.createdByRole === "super_admin";

      if (!isCreator || isAdminCreated) {
        return res.status(403).json({
          success: false,
          message:
            "Access denied. Employees can only delete tasks they created themselves.",
        });
      }
    }

    await existingTask.deleteOne();

    await writeTaskLog({
      req,
      task: existingTask,
      action: "DELETED",
      details: { title: existingTask.title },
    });

    await recordAuditLog({
      req,
      action: "TASK_DELETED",
      resourceType: "Task",
      resourceId: existingTask._id,
      details: { title: existingTask.title },
    });

    emitTaskEvent("task:deleted", { _id: existingTask._id, teamId: existingTask.teamId });
    return res.json({ message: "Task deleted successfully", task: existingTask });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
