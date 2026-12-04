import api from "../config/api";

export async function getUsers() {
  const response = await api.get("/users");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getUserById(id) {
  const response = await api.get(`/users/${id}`);
  return response.data;
}

export async function createUser(userPayload) {
  const response = await api.post("/users", userPayload);
  return response.data;
}

export async function updateUser(id, userPayload) {
  const response = await api.put(`/users/${id}`, userPayload);
  return response.data;
}

export async function deleteUser(id) {
  const response = await api.delete(`/users/${id}`);
  return response.data;
}
