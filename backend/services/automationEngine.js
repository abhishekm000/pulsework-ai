const AutomationRule = require("../models/AutomationRule");
const AutomationLog = require("../models/AutomationLog");
const Task = require("../models/Task");
const Project = require("../models/Project");
const Notification = require("../models/Notification");

const runAutomationCycle = async () => {
  const rules = await AutomationRule.find({ enabled: true });
  const now = new Date();
  const results = [];

  for (const rule of rules) {
    let affectedCount = 0;
    let summary = "";

    try {
      if (rule.trigger === "deadline_approaching") {
        const horizon = new Date(
          now.getTime() + (rule.hoursBeforeDeadline || 24) * 60 * 60 * 1000
        );
        const upcomingTasks = await Task.find({
          status: { $ne: "Completed" },
          dueDate: { $gte: now, $lte: horizon },
          assignedUserId: { $ne: null },
        }).lean();

        for (const t of upcomingTasks) {
          const exists = await Notification.findOne({
            userId: t.assignedUserId,
            relatedTaskId: t._id,
            type: "deadline_approaching",
          });
          if (!exists) {
            await Notification.create({
              userId: t.assignedUserId,
              type: "deadline_approaching",
              title: "Deadline Approaching",
              message: `Task "${t.title}" is due on ${new Date(t.dueDate).toLocaleDateString()}.`,
              relatedTaskId: t._id,
            });
            affectedCount += 1;
          }
        }
        summary = `Sent ${affectedCount} upcoming deadline reminder(s).`;
      } else if (rule.trigger === "task_overdue") {
        const overdueTasks = await Task.find({
          status: { $ne: "Completed" },
          dueDate: { $lt: now },
          assignedUserId: { $ne: null },
        }).lean();

        for (const t of overdueTasks) {
          const exists = await Notification.findOne({
            userId: t.assignedUserId,
            relatedTaskId: t._id,
            type: "task_overdue",
          });
          if (!exists) {
            await Notification.create({
              userId: t.assignedUserId,
              type: "task_overdue",
              title: "Task Overdue",
              message: `Task "${t.title}" passed its due date (${new Date(t.dueDate).toLocaleDateString()}).`,
              relatedTaskId: t._id,
            });
            affectedCount += 1;
          }
        }
        summary = `Flagged ${affectedCount} overdue task(s).`;
      } else if (rule.trigger === "project_completed") {
        const activeProjects = await Project.find({ status: { $ne: "Completed" } });
        for (const proj of activeProjects) {
          const pTasks = await Task.find({ projectId: proj._id }).lean();
          if (pTasks.length > 0 && pTasks.every((t) => t.status === "Completed")) {
            proj.status = "Completed";
            proj.progress = 100;
            await proj.save();
            affectedCount += 1;

            for (const mId of proj.members || []) {
              await Notification.create({
                userId: mId,
                type: "task_completed",
                title: "Project Completed",
                message: `All tasks in project "${proj.name}" are completed!`,
              }).catch(() => {});
            }
          }
        }
        summary = `Auto-completed ${affectedCount} project(s).`;
      }

      rule.lastRunAt = now;
      rule.executionCount += 1;
      await rule.save();

      await AutomationLog.create({
        ruleId: rule._id,
        ruleName: rule.name,
        trigger: rule.trigger,
        affectedCount,
        status: "success",
        summary,
      });

      results.push({ ruleId: rule._id, name: rule.name, affectedCount, summary });
    } catch (err) {
      await AutomationLog.create({
        ruleId: rule._id,
        ruleName: rule.name,
        trigger: rule.trigger,
        affectedCount: 0,
        status: "failed",
        summary: err.message,
      }).catch(() => {});
    }
  }

  return results;
};

module.exports = { runAutomationCycle };
