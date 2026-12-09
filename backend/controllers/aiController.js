const { z } = require("zod");
const AiConversation = require("../models/AiConversation");
const AiConfig = require("../models/AiConfig");
const AiUsage = require("../models/AiUsage");
const Task = require("../models/Task");
const Project = require("../models/Project");
const TaskLog = require("../models/TaskLog");
const {
  generateCompletion,
  getActiveConfig,
  sanitizeAiInput,
} = require("../services/aiProviderService");
const { isAdminRole } = require("../config/permissions");
const { recordAuditLog } = require("../utils/auditLogger");

const planSchema = z.object({
  projectName: z.string().min(2).max(120),
  summary: z.string().max(1000).optional().default(""),
  tasks: z
    .array(
      z.object({
        title: z.string().min(2).max(150),
        description: z.string().min(2).max(2000),
        priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
        dueDate: z.string(),
      })
    )
    .min(1)
    .max(20),
});

const extractJsonFromText = (raw) => {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("AI did not return valid JSON.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
};

// POST /api/ai/generate (Existing task summarizer)
const generateResponse = async (req, res, next) => {
  try {
    const { prompt } = req.body;
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task description is required",
      });
    }
    if (prompt.length > 4000) {
      return res.status(400).json({
        success: false,
        message: "Task description cannot exceed 4000 characters",
      });
    }

    const summaryPrompt = `
You are an AI task summarizer.
Summarize the following task description in 2 to 3 sentences.
Instructions:
- Keep only the important points.
- Use simple and clear English.
- Do not add any new information.
- Return only the summary.

Task Description:
${prompt.trim()}
    `.trim();

    const result = await generateCompletion({
      userId: req.user._id,
      actionType: "summarize",
      prompt: summaryPrompt,
    });

    res.status(200).json({
      success: true,
      response: result.text,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/ai/conversations
const getConversations = async (req, res, next) => {
  try {
    const conversations = await AiConversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();
    res.json({ success: true, conversations });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/conversations
const createConversation = async (req, res, next) => {
  try {
    const title = req.body?.title?.trim() || "New AI Conversation";
    const conv = await AiConversation.create({
      userId: req.user._id,
      title,
      messages: [],
    });
    res.status(201).json({ success: true, conversation: conv });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/ai/conversations/:id
const updateConversation = async (req, res, next) => {
  try {
    const conv = await AiConversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!conv) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (req.body.title) {
      conv.title = String(req.body.title).trim().slice(0, 120);
    }
    if (req.body.clear === true) {
      conv.messages = [];
    }
    await conv.save();
    res.json({ success: true, conversation: conv });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/ai/conversations/:id
const deleteConversation = async (req, res, next) => {
  try {
    const deleted = await AiConversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    res.json({ success: true, message: "Conversation deleted." });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/chat
const chatWithAi = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    const cleanMessage = sanitizeAiInput(message);
    if (!cleanMessage) {
      return res.status(400).json({ success: false, message: "Message is required." });
    }

    let conv = null;
    if (conversationId) {
      conv = await AiConversation.findOne({
        _id: conversationId,
        userId: req.user._id,
      });
    }
    if (!conv) {
      conv = await AiConversation.create({
        userId: req.user._id,
        title: cleanMessage.slice(0, 48),
        messages: [],
      });
    }

    // Load user's real tasks as context (never expose other users' private tasks)
    const taskFilter = isAdminRole(req.user.role)
      ? {}
      : { $or: [{ assignedUserId: req.user._id }, { createdBy: req.user._id }] };
    const tasks = await Task.find(taskFilter)
      .select("title status priority dueDate assignedTo")
      .sort({ dueDate: 1 })
      .limit(15)
      .lean();

    const taskContext = tasks
      .map(
        (t) =>
          `- "${t.title}" | Status: ${t.status} | Priority: ${t.priority} | Due: ${
            t.dueDate ? new Date(t.dueDate).toISOString().split("T")[0] : "N/A"
          }`
      )
      .join("\n");

    const recentHistory = conv.messages
      .slice(-6)
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n");

    const prompt = `
User Name: ${req.user.name || req.user.email} (Role: ${req.user.role})
Current Workspace Tasks:
${taskContext || "No tasks yet."}

Recent Conversation:
${recentHistory || "None"}

User Message:
${cleanMessage}
    `.trim();

    const result = await generateCompletion({
      userId: req.user._id,
      actionType: "chat",
      prompt,
      systemInstruction:
        "You are PulseWork AI, an intelligent productivity assistant. Help the user plan tasks, prioritize deadlines, and answer productivity questions clearly using their workspace task context.",
    });

    conv.messages.push({ role: "user", content: cleanMessage });
    conv.messages.push({ role: "assistant", content: result.text });
    conv.totalTokens += result.estimatedTokens;
    conv.provider = result.provider;
    conv.model = result.model;
    if (conv.title === "New AI Conversation" && cleanMessage) {
      conv.title = cleanMessage.slice(0, 48);
    }
    await conv.save();

    res.json({
      success: true,
      reply: result.text,
      conversation: conv,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/plan-project (Returns structured plan for user confirmation before saving)
const planProjectWithAi = async (req, res, next) => {
  try {
    const goal = sanitizeAiInput(req.body?.goal || "");
    if (!goal || goal.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Please describe your project goal or request.",
      });
    }

    const today = new Date().toISOString().split("T")[0];
    const prompt = `
Today's date is ${today}.
Break down the following user goal into a structured project plan and actionable tasks.
Return ONLY valid JSON matching this exact structure (no extra text):
{
  "projectName": "Short clear project name",
  "summary": "2 sentence overview of the plan",
  "tasks": [
    {
      "title": "Actionable task title",
      "description": "Clear description of what to do",
      "priority": "Low" | "Medium" | "High",
      "dueDate": "YYYY-MM-DD"
    }
  ]
}
Keep between 3 and 8 realistic tasks with staggered dueDates starting from today.

User Goal:
${goal}
    `.trim();

    const result = await generateCompletion({
      userId: req.user._id,
      actionType: "plan_project",
      prompt,
    });

    const parsed = extractJsonFromText(result.text);
    const validated = planSchema.safeParse(parsed);
    if (!validated.success) {
      return res.status(502).json({
        success: false,
        message: "AI returned an invalid plan format. Please try again.",
      });
    }

    res.json({
      success: true,
      requiresConfirmation: true,
      plan: validated.data,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/confirm-plan (Saves confirmed project + tasks to MongoDB)
const confirmAiPlan = async (req, res, next) => {
  try {
    const validated = planSchema.safeParse(req.body?.plan);
    if (!validated.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid project plan payload.",
      });
    }

    const { projectName, summary, tasks } = validated.data;
    const lastDue = tasks[tasks.length - 1]?.dueDate || null;

    const project = await Project.create({
      name: projectName,
      description: summary,
      ownerId: req.user._id,
      members: [req.user._id],
      status: "Active",
      deadline: lastDue ? new Date(lastDue) : null,
      tags: ["ai-generated"],
    });

    const createdTasks = [];
    for (const item of tasks) {
      const t = await Task.create({
        title: item.title,
        description: item.description,
        priority: item.priority,
        dueDate: new Date(item.dueDate),
        status: "Pending",
        assignedTo: req.user.name || req.user.fullName || req.user.email,
        assignedUserId: req.user._id,
        createdBy: req.user._id,
        createdByRole: isAdminRole(req.user.role) ? "admin" : "user",
        projectId: project._id,
        tags: ["ai-planned"],
      });
      createdTasks.push(t);

      await TaskLog.create({
        taskId: t._id,
        taskTitle: t.title,
        actorId: req.user._id,
        actorName: req.user.name || req.user.email,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: "CREATED",
        targetUser: t.assignedTo,
        details: { source: "ai_confirm_plan", projectId: project._id },
      }).catch(() => {});
    }

    await recordAuditLog({
      req,
      action: "AI_PLAN_CONFIRMED",
      resourceType: "Project",
      resourceId: project._id,
      details: { projectName, taskCount: createdTasks.length },
    });

    res.status(201).json({
      success: true,
      message: `Created project "${project.name}" with ${createdTasks.length} tasks.`,
      project,
      tasks: createdTasks,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/document
const processDocument = async (req, res, next) => {
  try {
    const { mode = "summarize", content } = req.body;
    const cleanContent = sanitizeAiInput(content || "");
    if (!cleanContent) {
      return res.status(400).json({ success: false, message: "Content is required." });
    }

    const modeInstructions = {
      summarize: "Provide a clear executive summary of the following text.",
      extract_points: "Extract the key action items and bullet points from the following text.",
      rewrite: "Rewrite the following text to be clearer, concise, and professional.",
      email: "Turn the following notes into a polished, professional email.",
      meeting_summary: "Create a structured meeting summary with decisions and next steps.",
      notes_to_tasks: "Convert the following notes into a numbered list of concrete tasks with suggested priorities.",
    };

    const instruction = modeInstructions[mode] || modeInstructions.summarize;
    const result = await generateCompletion({
      userId: req.user._id,
      actionType: "document",
      prompt: `${instruction}\n\nText:\n${cleanContent.slice(0, 6000)}`,
    });

    res.json({
      success: true,
      result: result.text,
      mode,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/ai/recommendations
const getProductivityRecommendations = async (req, res, next) => {
  try {
    const taskFilter = isAdminRole(req.user.role)
      ? {}
      : { $or: [{ assignedUserId: req.user._id }, { createdBy: req.user._id }] };

    const tasks = await Task.find(taskFilter)
      .select("title priority status dueDate")
      .sort({ dueDate: 1 })
      .limit(20)
      .lean();

    if (tasks.length === 0) {
      return res.json({
        success: true,
        recommendations:
          "You have no tasks yet. Create your first task or ask the AI Project Planner to break down a goal!",
      });
    }

    const now = new Date();
    const overdue = tasks.filter(
      (t) => t.status !== "Completed" && new Date(t.dueDate) < now
    ).length;

    const summary = tasks
      .map(
        (t) =>
          `- ${t.title} [${t.priority}] (${t.status}) due ${
            new Date(t.dueDate).toISOString().split("T")[0]
          }`
      )
      .join("\n");

    const result = await generateCompletion({
      userId: req.user._id,
      actionType: "recommendations",
      prompt: `Analyze this user's workload (${tasks.length} tasks, ${overdue} overdue) and provide 4 concise, actionable recommendations for prioritization, deadline conflict prevention, and productivity:\n\n${summary}`,
    });

    res.json({
      success: true,
      recommendations: result.text,
      stats: { total: tasks.length, overdue },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/ai/config (Admin)
const getAiConfig = async (_req, res, next) => {
  try {
    const cfg = await getActiveConfig();
    const totalRequests = await AiUsage.countDocuments();
    const usageAgg = await AiUsage.aggregate([
      {
        $group: {
          _id: "$provider",
          requests: { $sum: 1 },
          tokens: { $sum: "$estimatedTokens" },
        },
      },
    ]);

    res.json({
      success: true,
      config: cfg,
      usage: {
        totalRequests,
        byProvider: usageAgg,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/ai/config (Admin)
const updateAiConfig = async (req, res, next) => {
  try {
    const {
      provider,
      model,
      customEndpoint,
      dailyUserLimit,
      maxTokensPerRequest,
      temperature,
      enabled,
    } = req.body;

    if (provider === "custom" && (!customEndpoint || !String(customEndpoint).trim())) {
      return res.status(400).json({
        success: false,
        message: "Custom endpoint URL is required when using the custom AI provider.",
      });
    }

    const cfg = await AiConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          ...(provider ? { provider } : {}),
          ...(model ? { model } : {}),
          ...(customEndpoint !== undefined ? { customEndpoint } : {}),
          ...(dailyUserLimit !== undefined ? { dailyUserLimit } : {}),
          ...(maxTokensPerRequest !== undefined ? { maxTokensPerRequest } : {}),
          ...(temperature !== undefined ? { temperature } : {}),
          ...(typeof enabled === "boolean" ? { enabled } : {}),
          updatedBy: req.user._id,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    await recordAuditLog({
      req,
      action: "AI_CONFIG_UPDATED",
      resourceType: "AiConfig",
      resourceId: cfg._id,
      details: { provider: cfg.provider, model: cfg.model, enabled: cfg.enabled },
    });

    res.json({ success: true, config: cfg });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateResponse,
  getConversations,
  createConversation,
  updateConversation,
  deleteConversation,
  chatWithAi,
  planProjectWithAi,
  confirmAiPlan,
  processDocument,
  getProductivityRecommendations,
  getAiConfig,
  updateAiConfig,
};
