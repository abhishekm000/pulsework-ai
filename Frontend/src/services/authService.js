import api from "../config/api";

export async function login(credentials) {
  const response = await api.post("/auth/login", credentials);
  return response.data;
}

export async function registerUser(payload) {
  // Supports FormData (with profileImage) or JSON
  const response = await api.post("/auth/register", payload);
  return response.data;
}

export async function logout() {
  const response = await api.post("/auth/logout");
  return response.data;
}

export async function logoutAll() {
  const response = await api.post("/auth/logout-all");
  return response.data;
}

export async function getMe() {
  const response = await api.get("/auth/me");
  return response.data;
}

export async function refreshSession() {
  const response = await api.post("/auth/refresh");
  return response.data;
}

export async function forgotPassword(email) {
  const response = await api.post("/auth/forgot-password", { email });
  return response.data;
}

export async function resetPassword(payload) {
  const response = await api.post("/auth/reset-password", payload);
  return response.data;
}

export async function verifyEmail(token) {
  const response = await api.post("/auth/verify-email", { token });
  return response.data;
}

export async function resendVerification() {
  const response = await api.post("/auth/resend-verification");
  return response.data;
}

export async function updateProfile(payload) {
  const response = await api.put("/auth/profile", payload);
  return response.data;
}

export async function uploadAvatar(file) {
  const formData = new FormData();
  formData.append("profileImage", file);
  const response = await api.post("/auth/profile/avatar", formData, {
    timeout: 60000,
  });
  return response.data;
}

export async function changePassword(payload) {
  const response = await api.put("/auth/change-password", payload);
  return response.data;
}

export async function deleteAccount(password) {
  const response = await api.delete("/auth/account", { data: { password } });
  return response.data;
}

export async function getSessions() {
  const response = await api.get("/auth/sessions");
  return response.data;
}

export async function revokeSession(sessionId) {
  const response = await api.delete(`/auth/sessions/${sessionId}`);
  return response.data;
}

export async function getLoginHistory(limit = 20) {
  const response = await api.get("/auth/login-history", { params: { limit } });
  return response.data;
}
