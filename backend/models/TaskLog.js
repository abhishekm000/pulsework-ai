const mongoose = require("mongoose");

const taskLogSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      index: true,
    },
    taskTitle: {
      type: String,
      required: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    actorName: {
      type: String,
      default: "System",
    },
    actorEmail: {
      type: String,
      default: "",
    },
    actorRole: {
      type: String,
      default: "user",
    },
    action: {
      type: String,
      enum: ["CREATED", "UPDATED", "DELETED", "STATUS_CHANGED"],
      required: true,
    },
    targetUser: {
      type: String,
      default: "",
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

taskLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("TaskLog", taskLogSchema);
