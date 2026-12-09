const Team = require("../models/Team");
const Task = require("../models/Task");
const TaskLog = require("../models/TaskLog");
const Notification = require("../models/Notification");
const { isAdminRole } = require("../config/permissions");
const { recordAuditLog } = require("../utils/auditLogger");
const {
  emitToUser,
  emitToAdmins,
  emitTaskEvent,
} = require("../services/socketService");

// GET /api/teams
exports.getTeams = async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    const filter = admin ? {} : { members: req.user._id };

    const teams = await Team.find(filter)
      .populate("members", "name fullName email jobTitle department isActive")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    const teamIds = teams.map((t) => t._id);
    const teamTasks = await Task.find({ teamId: { $in: teamIds } })
      .sort({ createdAt: -1 })
      .lean();

    const enriched = teams.map((team) => ({
      ...team,
      tasks: teamTasks.filter((task) => String(task.teamId) === String(team._id)),
    }));

    res.json({ success: true, teams: enriched });
  } catch (error) {
    next(error);
  }
};

// POST /api/teams (Admin only)
exports.createTeam = async (req, res, next) => {
  try {
    const { name, description, members = [] } = req.body;
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Team name is required." });
    }

    const memberIds = Array.isArray(members) ? [...new Set(members.map(String))] : [];

    const team = await Team.create({
      name: name.trim(),
      description: description ? String(description).trim() : "",
      members: memberIds,
      createdBy: req.user._id,
    });

    await recordAuditLog({
      req,
      action: "TEAM_CREATED",
      resourceType: "Team",
      resourceId: team._id,
      details: { name: team.name, memberCount: memberIds.length },
    });

    for (const mId of memberIds) {
      const notif = await Notification.create({
        userId: mId,
        type: "system",
        title: "Added to Team",
        message: `Admin added you to team "${team.name}".`,
      }).catch(() => null);
      if (notif) emitToUser(mId, "notification:new", notif);
      emitToUser(mId, "team:created", { teamId: team._id });
    }
    emitToAdmins("team:created", { teamId: team._id });

    const populated = await Team.findById(team._id)
      .populate("members", "name fullName email jobTitle department isActive")
      .lean();

    res.status(201).json({ success: true, team: { ...populated, tasks: [] } });
  } catch (error) {
    next(error);
  }
};

// PUT /api/teams/:id (Admin only)
exports.updateTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: "Team not found." });
    }

    const { name, description, members } = req.body;
    if (name !== undefined && String(name).trim()) {
      team.name = String(name).trim();
    }
    if (description !== undefined) {
      team.description = String(description).trim();
    }
    if (Array.isArray(members)) {
      team.members = [...new Set(members.map(String))];
    }

    await team.save();

    // Sync teamName on existing team tasks if renamed
    if (name !== undefined) {
      await Task.updateMany(
        { teamId: team._id },
        { $set: { teamName: team.name, assignedTo: `Team: ${team.name}` } }
      );
    }

    await recordAuditLog({
      req,
      action: "TEAM_UPDATED",
      resourceType: "Team",
      resourceId: team._id,
      details: { name: team.name },
    });

    const populated = await Team.findById(team._id)
      .populate("members", "name fullName email jobTitle department isActive")
      .lean();

    emitToAdmins("team:updated", { teamId: team._id });
    for (const m of populated.members || []) {
      emitToUser(m._id, "team:updated", { teamId: team._id });
    }

    res.json({ success: true, team: populated });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/teams/:id (Admin only)
exports.deleteTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: "Team not found." });
    }

    await Task.deleteMany({ teamId: team._id });
    await team.deleteOne();

    await recordAuditLog({
      req,
      action: "TEAM_DELETED",
      resourceType: "Team",
      resourceId: team._id,
      details: { name: team.name },
    });

    res.json({ success: true, message: "Team and its team tasks deleted." });
  } catch (error) {
    next(error);
  }
};

// POST /api/teams/:id/tasks (Admin only)
exports.assignTeamTask = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: "Team not found." });
    }

    const { title, description, priority = "Medium", dueDate, status = "Pending" } = req.body;
    if (!title || !description || !dueDate) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and due date are required.",
      });
    }

    const task = await Task.create({
      title: String(title).trim(),
      description: String(description).trim(),
      assignedTo: `Team: ${team.name}`,
      teamId: team._id,
      teamName: team.name,
      createdBy: req.user._id,
      createdByRole: "admin",
      priority,
      dueDate,
      status,
    });

    await TaskLog.create({
      taskId: task._id,
      taskTitle: task.title,
      actorId: req.user._id,
      actorName: req.user.name || req.user.email,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: "CREATED",
      targetUser: `Team: ${team.name}`,
      details: { teamId: team._id, priority: task.priority },
    }).catch(() => {});

    await recordAuditLog({
      req,
      action: "TEAM_TASK_ASSIGNED",
      resourceType: "Task",
      resourceId: task._id,
      details: { teamName: team.name, title: task.title },
    });

    for (const memberId of team.members || []) {
      const notif = await Notification.create({
        userId: memberId,
        type: "task_assigned",
        title: `New Team Task (${team.name})`,
        message: `Admin assigned "${task.title}" to team ${team.name}.`,
        relatedTaskId: task._id,
      }).catch(() => null);
      if (notif) emitToUser(memberId, "notification:new", notif);
      emitToUser(memberId, "team:updated", { teamId: team._id });
    }
    emitTaskEvent("task:created", task);

    res.status(201).json({ success: true, task });
  } catch (error) {
    next(error);
  }
};
