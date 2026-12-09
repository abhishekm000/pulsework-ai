const mongoose = require("mongoose");

const aiConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
    },
    provider: {
      type: String,
      enum: ["gemini", "openai", "anthropic", "custom"],
      default: "gemini",
    },
    model: {
      type: String,
      default: "gemini-2.5-flash",
    },
    customEndpoint: {
      type: String,
      default: "",
    },
    dailyUserLimit: {
      type: Number,
      min: 1,
      max: 1000,
      default: 50,
    },
    maxTokensPerRequest: {
      type: Number,
      min: 100,
      max: 8192,
      default: 1500,
    },
    temperature: {
      type: Number,
      min: 0,
      max: 1.5,
      default: 0.4,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AiConfig", aiConfigSchema);
