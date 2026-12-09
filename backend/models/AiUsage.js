const mongoose = require("mongoose");

const aiUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    provider: {
      type: String,
      required: true,
    },
    model: {
      type: String,
      required: true,
    },
    actionType: {
      type: String,
      enum: [
        "summarize",
        "chat",
        "plan_project",
        "document",
        "recommendations",
      ],
      required: true,
    },
    estimatedTokens: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

aiUsageSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("AiUsage", aiUsageSchema);
