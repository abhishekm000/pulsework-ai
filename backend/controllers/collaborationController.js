const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Project = require("../models/Project");
const CalendarEvent = require("../models/CalendarEvent");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { isAdminRole } = require("../config/permissions");

// GET /api/collaboration/tasks/:id/comments
exports.getTaskComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found." });
    }

    const comments = await Comment.find({ taskId: task._id })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ success: true, comments });
  } catch (error) {
    next(error);
  }
};

// POST /api/collaboration/tasks/:id/comments
exports.addTaskComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ success: false, message: "Comment cannot be empty." });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found." });
    }

    // Parse @mentions by email or first name
    const mentionMatches = content.match(/@([a-zA-Z0-9._-]+)/g) || [];
    const mentionIds = [];
    if (mentionMatches.length > 0) {
      const tokens = mentionMatches.map((m) => m.slice(1).toLowerCase());
      const users = await User.find().select("_id name email").lean();
      for (const u of users) {
        const uname = (u.name || "").toLowerCase().replace(/\s+/g, "");
        const uemailPrefix = (u.email || "").split("@")[0].toLowerCase();
        if (tokens.includes(uname) || tokens.includes(uemailPrefix)) {
          mentionIds.push(u._id);
        }
      }
    }

    const comment = await Comment.create({
      taskId: task._id,
      authorId: req.user._id,
      authorName: req.user.name || req.user.fullName || req.user.email,
      authorEmail: req.user.email,
      content: content.trim(),
      mentions: mentionIds,
    });

    // Notify task assignee and mentioned users
    const notifyTargets = new Set(mentionIds.map(String));
    if (task.assignedUserId && String(task.assignedUserId) !== String(req.user._id)) {
      notifyTargets.add(String(task.assignedUserId));
    }

    for (const uid of notifyTargets) {
      if (uid === String(req.user._id)) continue;
      Notification.create({
        userId: uid,
        type: "task_updated",
        title: `New comment on "${task.title}"`,
        message: `${comment.authorName}: ${comment.content.slice(0, 120)}`,
        relatedTaskId: task._id,
      }).catch(() => {});
    }

    res.status(201).json({ success: true, comment });
  } catch (error) {
    next(error);
  }
};

// GET /api/collaboration/calendar
exports.getCalendarFeed = async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    const taskFilter = admin
      ? {}
      : { $or: [{ assignedUserId: req.user._id }, { createdBy: req.user._id }] };

    const projectFilter = admin
      ? {}
      : { $or: [{ ownerId: req.user._id }, { members: req.user._id }] };

    const [events, tasks, projects] = await Promise.all([
      CalendarEvent.find({ userId: req.user._id }).sort({ startDate: 1 }).lean(),
      Task.find(taskFilter).select("title dueDate priority status").lean(),
      Project.find(projectFilter).select("name deadline milestones").lean(),
    ]);

    const feed = [
      ...events.map((e) => ({
        id: String(e._id),
        title: e.title,
        description: e.description,
        date: e.startDate,
        type: e.type,
        source: "event",
      })),
      ...tasks
        .filter((t) => t.dueDate)
        .map((t) => ({
          id: `task-${t._id}`,
          title: `Task Due: ${t.title}`,
          date: t.dueDate,
          type: "task",
          priority: t.priority,
          status: t.status,
          source: "task",
        })),
      ...projects.flatMap((p) => {
        const items = [];
        if (p.deadline) {
          items.push({
            id: `proj-${p._id}`,
            title: `Project Deadline: ${p.name}`,
            date: p.deadline,
            type: "milestone",
            source: "project",
          });
        }
        for (const m of p.milestones || []) {
          items.push({
            id: `ms-${m._id}`,
            title: `${p.name} — ${m.title}`,
            date: m.dueDate,
            type: "milestone",
            completed: m.completed,
            source: "milestone",
          });
        }
        return items;
      }),
    ];

    feed.sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json({ success: true, events: feed });
  } catch (error) {
    next(error);
  }
};

// POST /api/collaboration/calendar
exports.createCalendarEvent = async (req, res, next) => {
  try {
    const { title, description, startDate, endDate, type } = req.body;
    if (!title || !startDate) {
      return res
        .status(400)
        .json({ success: false, message: "Title and start date are required." });
    }

    const event = await CalendarEvent.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : "",
      userId: req.user._id,
      startDate,
      endDate: endDate || null,
      type: type || "event",
    });

    res.status(201).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/collaboration/calendar/:id
exports.deleteCalendarEvent = async (req, res, next) => {
  try {
    const deleted = await CalendarEvent.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }
    res.json({ success: true, message: "Event deleted." });
  } catch (error) {
    next(error);
  }
};
