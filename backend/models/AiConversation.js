const mongoose = require("mongoose");

const aiMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: "New AI Conversation",
      maxlength: 120,
    },
    messages: {
      type: [aiMessageSchema],
      default: [],
    },
    totalTokens: {
      type: Number,
      default: 0,
    },
    provider: {
      type: String,
      default: "gemini",
    },
    model: {
      type: String,
      default: "gemini-2.5-flash",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AiConversation", aiConversationSchema);
