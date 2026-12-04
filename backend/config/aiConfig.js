const { GoogleGenAI } = require("@google/genai");

let cachedClient = null;
let cachedApiKey = null;

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
};

const aiConfig = {
  getAiClient,
  get model() {
    return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  },
};

module.exports = aiConfig;
