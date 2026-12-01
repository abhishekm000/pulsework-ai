import axios from "axios";

const DEFAULT_BASE_URL = "https://jsonplaceholder.typicode.com";

/**
 * Configured Axios instance for Pulsework AI Mock REST API communication.
 */
const apiClient = axios.create({
  baseURL: import.meta?.env?.VITE_API_BASE_URL || DEFAULT_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    config.metadata = { startTime: Date.now() };
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    let message = "Unable to connect to the Mock API. Please try again.";

    if (error.code === "ECONNABORTED") {
      message = "Request timed out while contacting the Mock API.";
    } else if (error.response) {
      const status = error.response.status;
      message = `Mock API responded with status ${status}${
        error.response.statusText ? ` (${error.response.statusText})` : ""
      }.`;
    } else if (error.request) {
      message = "Network error: could not reach the Mock API server.";
    } else if (error.message) {
      message = error.message;
    }

    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status;
    normalizedError.originalError = error;

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
