const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");
const AiUsage = require("../models/AiUsage");
const { isAdminRole } = require("../config/permissions");

router.use(protect);

// GET /api/analytics/user
router.get("/user", async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    const filter = admin
      ? {}
      : { $or: [{ assignedUserId: req.user._id }, { createdBy: req.user._id }] };

    const tasks = await Task.find(filter).lean();
    const now = new Date();

    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "Completed").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    const overdue = tasks.filter(
      (t) => t.status !== "Completed" && new Date(t.dueDate) < now
    ).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const productivityScore = Math.max(
      0,
      Math.min(100, completionRate + (total > 0 ? 10 : 0) - overdue * 5)
    );

    const priorityDistribution = {
      High: tasks.filter((t) => t.priority === "High" || t.priority === "Urgent").length,
      Medium: tasks.filter((t) => t.priority === "Medium").length,
      Low: tasks.filter((t) => t.priority === "Low").length,
    };

    // Last 7 days completed/created breakdown
    const weekly = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split("T")[0];
      const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
      const createdCount = tasks.filter(
        (t) => new Date(t.createdAt).toISOString().split("T")[0] === dayStr
      ).length;
      const completedCount = tasks.filter(
        (t) =>
          t.status === "Completed" &&
          new Date(t.updatedAt).toISOString().split("T")[0] === dayStr
      ).length;
      weekly.push({ day: dayLabel, date: dayStr, created: createdCount, completed: completedCount });
    }

    res.json({
      success: true,
      analytics: {
        total,
        completed,
        inProgress,
        pending: total - completed,
        overdue,
        completionRate,
        productivityScore,
        priorityDistribution,
        weekly,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/admin
router.get("/admin", adminOnly, async (_req, res, next) => {
  try {
    const [employees, projects, tasks, aiUsage] = await Promise.all([
      User.find({ role: "user" }).select("name email isActive status").lean(),
      Project.find().select("name status progress").lean(),
      Task.find().lean(),
      AiUsage.aggregate([
        {
          $group: {
            _id: "$actionType",
            count: { $sum: 1 },
            tokens: { $sum: "$estimatedTokens" },
          },
        },
      ]),
    ]);

    const employeePerformance = employees.map((emp) => {
      const empTasks = tasks.filter(
        (t) =>
          (t.assignedUserId && String(t.assignedUserId) === String(emp._id)) ||
          (t.assignedTo || "").toLowerCase() === (emp.email || "").toLowerCase() ||
          (t.assignedTo || "").toLowerCase() === (emp.name || "").toLowerCase()
      );
      const completed = empTasks.filter((t) => t.status === "Completed").length;
      return {
        id: emp._id,
        name: emp.name,
        email: emp.email,
        totalTasks: empTasks.length,
        completedTasks: completed,
        completionRate:
          empTasks.length > 0 ? Math.round((completed / empTasks.length) * 100) : 0,
      };
    });

    res.json({
      success: true,
      adminAnalytics: {
        totalEmployees: employees.length,
        totalProjects: projects.length,
        completedProjects: projects.filter((p) => p.status === "Completed").length,
        totalTasks: tasks.length,
        employeePerformance,
        aiUsage,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/export (CSV download)
router.get("/export", async (req, res, next) => {
  try {
    const admin = isAdminRole(req.user.role);
    const filter = admin
      ? {}
      : { $or: [{ assignedUserId: req.user._id }, { createdBy: req.user._id }] };

    const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
    const header = "Title,AssignedTo,Priority,Status,DueDate,CreatedAt\n";
    const rows = tasks
      .map((t) => {
        const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
        return [
          esc(t.title),
          esc(t.assignedTo),
          esc(t.priority),
          esc(t.status),
          esc(t.dueDate ? new Date(t.dueDate).toISOString().split("T")[0] : ""),
          esc(new Date(t.createdAt).toISOString()),
        ].join(",");
      })
      .join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="pulsework-report.csv"');
    res.send(header + rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
