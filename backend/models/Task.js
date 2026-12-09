const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [2, "Task title must be at least 2 characters"],
      maxlength: [150, "Task title cannot exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Task description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    assignedTo: {
      type: String,
      required: [true, "Assigned employee or user is required"],
      trim: true,
      maxlength: [100, "Assigned name cannot exceed 100 characters"],
    },
    assignedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    createdByRole: {
      type: String,
      enum: ["admin", "super_admin", "user"],
      default: "user",
    },
    priority: {
      type: String,
      enum: {
        values: ["Low", "Medium", "High", "Urgent"],
        message: "Priority must be Low, Medium, High, or Urgent",
      },
      default: "Medium",
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    status: {
      type: String,
      enum: {
        values: [
          "Pending",
          "To Do",
          "In Progress",
          "Under Review",
          "Completed",
          "On Hold",
        ],
        message:
          "Status must be Pending, To Do, In Progress, Under Review, Completed, or On Hold",
      },
      default: "Pending",
    },
    tags: {
      type: [String],
      default: [],
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
      index: true,
    },
    teamName: {
      type: String,
      default: "",
      trim: true,
    },
    subtasks: {
      type: [
        {
          title: { type: String, required: true, trim: true, maxlength: 150 },
          completed: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurrenceInterval: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly"],
      default: "none",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
