import api from "../config/api";

export async function generateTaskSummary(prompt) {
  const response = await api.post(
    "/ai/generate",
    { prompt: prompt.trim() },
    { timeout: 30000 }
  );
  return response.data;
}
