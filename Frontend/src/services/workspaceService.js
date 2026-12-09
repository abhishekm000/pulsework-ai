import api, { BACKEND_ORIGIN } from "../config/api";

// Projects
export async function getProjects() {
  const response = await api.get("/projects");
  return response.data;
}

export async function createProject(payload) {
  const response = await api.post("/projects", payload);
  return response.data;
}

export async function updateProject(id, payload) {
  const response = await api.put(`/projects/${id}`, payload);
  return response.data;
}

export async function deleteProject(id) {
  const response = await api.delete(`/projects/${id}`);
  return response.data;
}

// Comments & Calendar
export async function getTaskComments(taskId) {
  const response = await api.get(`/collaboration/tasks/${taskId}/comments`);
  return response.data;
}

export async function addTaskComment(taskId, content) {
  const response = await api.post(`/collaboration/tasks/${taskId}/comments`, {
    content,
  });
  return response.data;
}

export async function getCalendarFeed() {
  const response = await api.get("/collaboration/calendar");
  return response.data;
}

export async function createCalendarEvent(payload) {
  const response = await api.post("/collaboration/calendar", payload);
  return response.data;
}

export async function deleteCalendarEvent(id) {
  const response = await api.delete(`/collaboration/calendar/${id}`);
  return response.data;
}

// Analytics
export async function getUserAnalytics() {
  const response = await api.get("/analytics/user");
  return response.data;
}

export async function getAdminAnalytics() {
  const response = await api.get("/analytics/admin");
  return response.data;
}

export function getAnalyticsExportUrl() {
  return `${BACKEND_ORIGIN}/api/analytics/export`;
}

// Automations (Admin)
export async function getAutomationRules() {
  const response = await api.get("/automations/rules");
  return response.data;
}

export async function createAutomationRule(payload) {
  const response = await api.post("/automations/rules", payload);
  return response.data;
}

export async function toggleAutomationRule(id, enabled) {
  const response = await api.patch(`/automations/rules/${id}`, { enabled });
  return response.data;
}

export async function deleteAutomationRule(id) {
  const response = await api.delete(`/automations/rules/${id}`);
  return response.data;
}

export async function runAutomationsNow() {
  const response = await api.post("/automations/run");
  return response.data;
}

export async function getAutomationLogs() {
  const response = await api.get("/automations/logs");
  return response.data;
}

// Teams
export async function getTeams() {
  const response = await api.get("/teams");
  return response.data;
}

export async function createTeam(payload) {
  const response = await api.post("/teams", payload);
  return response.data;
}

export async function updateTeam(id, payload) {
  const response = await api.put(`/teams/${id}`, payload);
  return response.data;
}

export async function deleteTeam(id) {
  const response = await api.delete(`/teams/${id}`);
  return response.data;
}

export async function assignTeamTask(teamId, payload) {
  const response = await api.post(`/teams/${teamId}/tasks`, payload);
  return response.data;
}
