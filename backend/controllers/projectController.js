const Project = require("../models/Project");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const { isAdminRole } = require("../config/permissions");
const { recordAuditLog } = require("../utils/auditLogger");

const canAccessProject = (project, user) => {
  if (isAdminRole(user.role)) return true;
  const uid = String(user._id);
  if (String(project.ownerId) === uid) return true;
  return (project.members || []).some((m) => String(m._id || m) === uid);
};

// GET /api/projects
exports.getProjects = async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    const filter = admin
      ? {}
      : { $or: [{ ownerId: req.user._id }, { members: req.user._id }] };

    const projects = await Project.find(filter)
      .populate("ownerId", "name email")
      .populate("members", "name email role")
      .sort({ createdAt: -1 });

    // Attach task counts per project
    const projectIds = projects.map((p) => p._id);
    const tasks = await Task.find({ projectId: { $in: projectIds } }).lean();

    const enriched = projects.map((p) => {
      const pTasks = tasks.filter((t) => String(t.projectId) === String(p._id));
      const completed = pTasks.filter((t) => t.status === "Completed").length;
      const computedProgress =
        pTasks.length > 0 ? Math.round((completed / pTasks.length) * 100) : p.progress;
      return {
        ...p.toObject(),
        taskCount: pTasks.length,
        completedTaskCount: completed,
        progress: computedProgress,
      };
    });

    res.json({ success: true, projects: enriched });
  } catch (error) {
    next(error);
  }
};

// POST /api/projects
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, deadline, status, members = [], milestones = [], tags = [] } = req.body;
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Project name is required." });
    }

    const memberIds = Array.isArray(members) ? [...new Set(members.map(String))] : [];
    if (!memberIds.includes(String(req.user._id))) {
      memberIds.push(String(req.user._id));
    }

    const project = await Project.create({
      name: name.trim(),
      description: description ? String(description).trim() : "",
      ownerId: req.user._id,
      members: memberIds,
      status: status || "Active",
      deadline: deadline || null,
      milestones: Array.isArray(milestones) ? milestones : [],
      tags: Array.isArray(tags) ? tags : [],
    });

    await recordAuditLog({
      req,
      action: "PROJECT_CREATED",
      resourceType: "Project",
      resourceId: project._id,
      details: { name: project.name },
    });

    // Notify added members
    for (const mId of memberIds) {
      if (String(mId) !== String(req.user._id)) {
        Notification.create({
          userId: mId,
          type: "system",
          title: "Added to Project",
          message: `You were added to project "${project.name}".`,
        }).catch(() => {});
      }
    }

    res.status(201).json({ success: true, project });
  } catch (error) {
    next(error);
  }
};

// PUT /api/projects/:id
exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const { name, description, status, deadline, milestones, members, tags, progress } = req.body;
    if (name !== undefined) project.name = String(name).trim();
    if (description !== undefined) project.description = String(description).trim();
    if (status !== undefined) project.status = status;
    if (deadline !== undefined) project.deadline = deadline || null;
    if (Array.isArray(milestones)) project.milestones = milestones;
    if (Array.isArray(members)) project.members = members;
    if (Array.isArray(tags)) project.tags = tags;
    if (typeof progress === "number") project.progress = progress;

    await project.save();

    await recordAuditLog({
      req,
      action: "PROJECT_UPDATED",
      resourceType: "Project",
      resourceId: project._id,
    });

    res.json({ success: true, project });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    if (!isAdminRole(req.user.role) && String(project.ownerId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Only the project owner or Admin can delete this project.",
      });
    }

    await project.deleteOne();
    await recordAuditLog({
      req,
      action: "PROJECT_DELETED",
      resourceType: "Project",
      resourceId: project._id,
      details: { name: project.name },
    });

    res.json({ success: true, message: "Project deleted." });
  } catch (error) {
    next(error);
  }
};
