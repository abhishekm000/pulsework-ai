import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_API_URL || "http://localhost:3000/api",
  timeout: 10000,
  withCredentials: true,
});

export const BACKEND_ORIGIN = (
  import.meta.env.VITE_BACKEND_API_URL || "http://localhost:3000/api"
).replace(/\/api\/?$/, "");

export default api;
