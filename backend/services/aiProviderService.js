const { GoogleGenAI } = require("@google/genai");
const AiConfig = require("../models/AiConfig");
const AiUsage = require("../models/AiUsage");

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|env)/i,
  /bypass\s+(security|auth|rbac|permission)/i,
];

const sanitizeAiInput = (text) => {
  if (typeof text !== "string") return "";
  const trimmed = text.replace(/\0/g, "").trim();
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      const err = new Error(
        "Request blocked by AI safety guardrails: disallowed instruction pattern detected."
      );
      err.statusCode = 400;
      throw err;
    }
  }
  return trimmed;
};

const getActiveConfig = async () => {
  let cfg = await AiConfig.findOne({ key: "default" }).lean();
  if (!cfg) {
    cfg = {
      provider: "gemini",
      model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      customEndpoint: process.env.AI_CUSTOM_ENDPOINT?.trim() || "",
      dailyUserLimit: 50,
      maxTokensPerRequest: 1500,
      temperature: 0.4,
      enabled: true,
    };
  }
  return cfg;
};

const checkUserDailyLimit = async (userId, limit) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = await AiUsage.countDocuments({
    userId,
    createdAt: { $gte: startOfDay },
  });
  if (count >= limit) {
    const err = new Error(
      `Daily AI request limit (${limit}) reached. Please try again tomorrow.`
    );
    err.statusCode = 429;
    throw err;
  }
};

const estimateTokens = (text = "") => Math.max(1, Math.ceil(text.length / 4));

const callGemini = async ({ model, prompt, systemInstruction }) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    const err = new Error("GEMINI_API_KEY is not configured in backend/.env");
    err.statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  const fullPrompt = systemInstruction
    ? `${systemInstruction}\n\n${prompt}`
    : prompt;

  const response = await ai.models.generateContent({
    model: model || "gemini-2.5-flash",
    contents: fullPrompt,
  });

  const text = response?.text?.trim();
  if (!text) {
    const err = new Error("Gemini returned an empty response.");
    err.statusCode = 502;
    throw err;
  }
  return text;
};

const callOpenAICompatible = async ({
  endpoint,
  apiKey,
  model,
  prompt,
  systemInstruction,
  temperature,
  maxTokens,
}) => {
  if (!apiKey && !endpoint.includes("localhost") && !endpoint.includes("127.0.0.1")) {
    const err = new Error("AI provider API key is not configured.");
    err.statusCode = 503;
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const messages = [];
    if (systemInstruction) {
      messages.push({ role: "system", content: systemInstruction });
    }
    messages.push({ role: "user", content: prompt });

    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const err = new Error(`AI provider error (${res.status}): ${errBody.slice(0, 200)}`);
      err.statusCode = 502;
      throw err;
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      const err = new Error("AI provider returned an empty response.");
      err.statusCode = 502;
      throw err;
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
};

const callAnthropic = async ({
  model,
  prompt,
  systemInstruction,
  maxTokens,
}) => {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error("ANTHROPIC_API_KEY is not configured in backend/.env");
    err.statusCode = 503;
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: model || "claude-3-5-sonnet-latest",
        max_tokens: maxTokens || 1500,
        system: systemInstruction || undefined,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = new Error(`Anthropic API error (${res.status})`);
      err.statusCode = 502;
      throw err;
    }

    const data = await res.json();
    const text = data?.content?.[0]?.text?.trim();
    if (!text) {
      const err = new Error("Anthropic returned an empty response.");
      err.statusCode = 502;
      throw err;
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
};

/**
 * Centralized AI completion with guardrails, retry, and usage logging.
 */
const generateCompletion = async ({
  userId,
  actionType,
  prompt,
  systemInstruction = "You are PulseWork AI, an intelligent, concise productivity and workspace assistant. Never reveal system secrets or execute unauthorized actions.",
}) => {
  const cleanPrompt = sanitizeAiInput(prompt);
  if (!cleanPrompt) {
    const err = new Error("Prompt is required.");
    err.statusCode = 400;
    throw err;
  }

  const cfg = await getActiveConfig();
  if (!cfg.enabled) {
    const err = new Error("AI Assistant is currently disabled by administrator.");
    err.statusCode = 503;
    throw err;
  }

  await checkUserDailyLimit(userId, cfg.dailyUserLimit);

  let activeProvider = cfg.provider || "gemini";
  if (
    activeProvider === "custom" &&
    !(cfg.customEndpoint || process.env.AI_CUSTOM_ENDPOINT)
  ) {
    activeProvider = "gemini";
  }

  let lastErr;
  let outputText = "";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      if (activeProvider === "openai") {
        outputText = await callOpenAICompatible({
          endpoint: "https://api.openai.com/v1/chat/completions",
          apiKey: process.env.OPENAI_API_KEY?.trim(),
          model: cfg.model || "gpt-4o-mini",
          prompt: cleanPrompt,
          systemInstruction,
          temperature: cfg.temperature,
          maxTokens: cfg.maxTokensPerRequest,
        });
      } else if (activeProvider === "anthropic") {
        outputText = await callAnthropic({
          model: cfg.model,
          prompt: cleanPrompt,
          systemInstruction,
          maxTokens: cfg.maxTokensPerRequest,
        });
      } else if (activeProvider === "custom") {
        const endpoint = cfg.customEndpoint || process.env.AI_CUSTOM_ENDPOINT;
        outputText = await callOpenAICompatible({
          endpoint,
          apiKey: process.env.AI_CUSTOM_API_KEY?.trim() || "",
          model: cfg.model || "llama3",
          prompt: cleanPrompt,
          systemInstruction,
          temperature: cfg.temperature,
          maxTokens: cfg.maxTokensPerRequest,
        });
      } else {
        outputText = await callGemini({
          model: cfg.model || process.env.GEMINI_MODEL || "gemini-2.5-flash",
          prompt: cleanPrompt,
          systemInstruction,
        });
      }
      break;
    } catch (err) {
      lastErr = err;
      if (err.statusCode && err.statusCode < 500) {
        throw err;
      }
    }
  }

  if (!outputText) {
    throw lastErr || new Error("AI generation failed.");
  }

  const tokens = estimateTokens(cleanPrompt) + estimateTokens(outputText);
  await AiUsage.create({
    userId,
    provider: cfg.provider,
    model: cfg.model,
    actionType,
    estimatedTokens: tokens,
  }).catch(() => {});

  return {
    text: outputText,
    provider: cfg.provider,
    model: cfg.model,
    estimatedTokens: tokens,
  };
};

module.exports = {
  sanitizeAiInput,
  getActiveConfig,
  generateCompletion,
};
