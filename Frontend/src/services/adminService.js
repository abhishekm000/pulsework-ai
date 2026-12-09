import api from "../config/api";

export async function getAdminOverview() {
  const response = await api.get("/admin/users/overview");
  return response.data;
}

export async function getAdminEmployees(params = {}) {
  const response = await api.get("/admin/users", { params });
  return response.data;
}

export async function createAdminEmployee(payload) {
  const response = await api.post("/admin/users", payload);
  return response.data;
}

export async function updateAdminEmployee(id, payload) {
  const response = await api.put(`/admin/users/${id}`, payload);
  return response.data;
}

export async function updateAdminEmployeeStatus(id, payload) {
  const response = await api.patch(`/admin/users/${id}/status`, payload);
  return response.data;
}

export async function deleteAdminEmployee(id) {
  const response = await api.delete(`/admin/users/${id}`);
  return response.data;
}

export async function getAuditLogs(limit = 50) {
  const response = await api.get("/admin/users/logs/audit", { params: { limit } });
  return response.data;
}

export async function getTaskLogs(limit = 50) {
  const response = await api.get("/admin/users/logs/tasks", { params: { limit } });
  return response.data;
}
