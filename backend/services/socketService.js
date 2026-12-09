const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Team = require("../models/Team");
const { isAdminRole } = require("../config/permissions");
const { isOriginAllowed } = require("../config/corsConfig");

let io = null;

const parseCookies = (cookieHeader = "") => {
  const cookies = {};
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  });
  return cookies;
};

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket CORS blocked origin: ${origin}`));
      },
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  // Authenticate every Socket.IO connection via JWT cookie or auth.token
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || "");
      const token =
        socket.handshake.auth?.token ||
        cookies.token ||
        null;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        issuer: "pulseworks-api",
        audience: "pulseworks-client",
      });

      const user = await User.findById(decoded.id).select(
        "_id name email role isActive status"
      );
      if (!user || !user.isActive || user.status === "suspended") {
        return next(new Error("Unauthorized or inactive user"));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error("Invalid or expired socket token"));
    }
  });

  io.on("connection", async (socket) => {
    const uid = String(socket.user._id);
    socket.join(`user:${uid}`);

    if (isAdminRole(socket.user.role)) {
      socket.join("admins");
    }

    try {
      const teams = await Team.find({ members: socket.user._id })
        .select("_id")
        .lean();
      for (const team of teams) {
        socket.join(`team:${team._id}`);
      }
    } catch {
      // ignore team room join error
    }

    socket.on("team:join", (teamId) => {
      if (teamId) socket.join(`team:${teamId}`);
    });
  });

  return io;
};

const getIo = () => io;

const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(event, payload);
};

const emitToAdmins = (event, payload) => {
  if (!io) return;
  io.to("admins").emit(event, payload);
};

const emitToTeam = (teamId, event, payload) => {
  if (!io || !teamId) return;
  io.to(`team:${String(teamId)}`).emit(event, payload);
};

const emitTaskEvent = (event, task) => {
  if (!io || !task) return;
  emitToAdmins(event, task);
  if (task.assignedUserId) {
    emitToUser(task.assignedUserId._id || task.assignedUserId, event, task);
  }
  if (task.createdBy) {
    emitToUser(task.createdBy._id || task.createdBy, event, task);
  }
  if (task.teamId) {
    emitToTeam(task.teamId, event, task);
  }
};

module.exports = {
  initSocket,
  getIo,
  emitToUser,
  emitToAdmins,
  emitToTeam,
  emitTaskEvent,
};
