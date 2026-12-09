import api from "../config/api";

export async function generateTaskSummary(prompt) {
  const response = await api.post(
    "/ai/generate",
    { prompt: prompt.trim() },
    { timeout: 30000 }
  );
  return response.data;
}

export async function getConversations() {
  const response = await api.get("/ai/conversations");
  return response.data;
}

export async function createConversation(title) {
  const response = await api.post("/ai/conversations", { title });
  return response.data;
}

export async function updateConversation(id, payload) {
  const response = await api.patch(`/ai/conversations/${id}`, payload);
  return response.data;
}

export async function deleteConversation(id) {
  const response = await api.delete(`/ai/conversations/${id}`);
  return response.data;
}

export async function chatWithAi(message, conversationId = null) {
  const response = await api.post(
    "/ai/chat",
    { message, conversationId },
    { timeout: 35000 }
  );
  return response.data;
}

export async function planProjectWithAi(goal) {
  const response = await api.post("/ai/plan-project", { goal }, { timeout: 35000 });
  return response.data;
}

export async function confirmAiPlan(plan) {
  const response = await api.post("/ai/confirm-plan", { plan });
  return response.data;
}

export async function processAiDocument(mode, content) {
  const response = await api.post(
    "/ai/document",
    { mode, content },
    { timeout: 35000 }
  );
  return response.data;
}

export async function getAiRecommendations() {
  const response = await api.get("/ai/recommendations", { timeout: 35000 });
  return response.data;
}

export async function getAiConfig() {
  const response = await api.get("/ai/config");
  return response.data;
}

export async function updateAiConfig(payload) {
  const response = await api.put("/ai/config", payload);
  return response.data;
}
