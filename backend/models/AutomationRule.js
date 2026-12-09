const mongoose = require("mongoose");

const automationRuleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    trigger: {
      type: String,
      enum: [
        "deadline_approaching",
        "task_overdue",
        "project_completed",
        "recurring_task",
      ],
      required: true,
    },
    action: {
      type: String,
      enum: ["send_notification", "update_project_status", "clone_recurring_task"],
      required: true,
    },
    hoursBeforeDeadline: {
      type: Number,
      default: 24,
      min: 1,
      max: 168,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastRunAt: {
      type: Date,
      default: null,
    },
    executionCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AutomationRule", automationRuleSchema);
