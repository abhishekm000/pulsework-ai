import api from "../config/api";

export async function getTasks() {
  const response = await api.get("/tasks");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getTaskById(id) {
  const response = await api.get(`/tasks/${id}`);
  return response.data;
}

export async function createTask(taskPayload) {
  const response = await api.post("/tasks", taskPayload);
  return response.data;
}

export async function updateTask(id, taskPayload) {
  const response = await api.put(`/tasks/${id}`, taskPayload);
  return response.data;
}

export async function deleteTask(id) {
  const response = await api.delete(`/tasks/${id}`);
  return response.data;
}
