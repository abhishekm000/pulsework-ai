const aiConfig = require("../config/aiConfig");

const generateResponse = async (req, res) => {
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

    const ai = aiConfig.getAiClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        message: "GEMINI_API_KEY is not configured in backend/.env",
      });
    }

    // Summarization instructions
    const summaryPrompt = `
      You are an AI task summarizer.

      Summarize the following task description
      in 2 to 3 sentences.

      Instructions:
      - Keep only the important points.
      - Use simple and clear English.
      - Do not add any new information.
      - Return only the summary.

      Task Description:
      ${prompt.trim()}
    `;

    const response = await ai.models.generateContent({
      model: aiConfig.model,
      contents: summaryPrompt,
    });

    const summaryText = response?.text?.trim();
    if (!summaryText) {
      return res.status(502).json({
        success: false,
        message: "Gemini returned an empty response",
      });
    }

    res.status(200).json({
      success: true,
      response: summaryText,
    });
  } catch (error) {
    console.error("Gemini Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to generate task summary",
    });
  }
};

module.exports = { generateResponse };
