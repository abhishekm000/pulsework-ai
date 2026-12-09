import { io } from "socket.io-client";
import { BACKEND_ORIGIN, getStoredToken } from "../config/api";

let socket = null;

export function connectSocket() {
  if (socket && socket.connected) {
    return socket;
  }

  const token = getStoredToken();

  if (!socket) {
    socket = io(BACKEND_ORIGIN, {
      withCredentials: true,
      autoConnect: false,
      transports: ["websocket", "polling"],
      auth: token ? { token } : {},
    });
  } else if (token) {
    socket.auth = { token };
  }

  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket() {
  return socket;
}
