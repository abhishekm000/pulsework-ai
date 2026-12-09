const mongoose = require("mongoose");

const automationLogSchema = new mongoose.Schema(
  {
    ruleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AutomationRule",
      index: true,
    },
    ruleName: {
      type: String,
      required: true,
    },
    trigger: {
      type: String,
      required: true,
    },
    affectedCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["success", "failed"],
      default: "success",
    },
    summary: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AutomationLog", automationLogSchema);
