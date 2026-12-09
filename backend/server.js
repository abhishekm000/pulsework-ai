
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const http = require("http");
const express = require("express");
const cookieParser = require("cookie-parser");

const employeeRoutes = require("./routes/employeeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const userRoutes = require("./routes/userRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const authRoutes = require("./routes/authRoutes");
const adminUserRoutes = require("./routes/adminUserRoutes");
const aiRoutes = require("./routes/aiRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const projectRoutes = require("./routes/projectRoutes");
const collaborationRoutes = require("./routes/collaborationRoutes");
const automationRoutes = require("./routes/automationRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const teamRoutes = require("./routes/teamRoutes");
const { runAutomationCycle } = require("./services/automationEngine");
const { initSocket } = require("./services/socketService");

const helmetConfig = require("./config/helmetConfig");
const corsConfig = require("./config/corsConfig");
const connectDB = require("./config/dbConfig");
const { sanitizeInputs } = require("./middleware/sanitizeMiddleware");
const requestLogger = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

// Trust Render / reverse-proxy headers for rate limiting & secure cookies
app.set("trust proxy", 1);

// Connect to MongoDB Atlas (pulseworksDB)
connectDB();

// Security & CORS middleware (applied before API routes)
app.use(helmetConfig);
app.use(corsConfig);

// Body parsing, cookies & input sanitization
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeInputs);

// Winston HTTP request logging
app.use(requestLogger);

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check (Render default `/` and `/api/health`)
app.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", service: "pulseworks-backend" });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: "pulseworksDB" });
});

// Task 8: In-memory Employee API
app.use("/api/employees", employeeRoutes);

// Task 9: Sanitized MongoDB CRUD APIs (mounted at both /api/* and root paths)
app.use("/api/tasks", taskRoutes);
app.use("/tasks", taskRoutes);

app.use("/api/users", userRoutes);
app.use("/users", userRoutes);

// File upload routes
app.use("/api/upload", uploadRoutes);

// Authentication & Admin user management routes
app.use("/api/auth", authRoutes);
app.use("/api/admin/users", adminUserRoutes);

// AI routes
app.use("/api/ai", aiRoutes);

// Notification, Project, Collaboration, Automation & Analytics routes
app.use("/api/notifications", notificationRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/collaboration", collaborationRoutes);
app.use("/api/automations", automationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/teams", teamRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Centralized error handler
app.use(errorHandler);

if (require.main === module) {
  const server = http.createServer(app);
  initSocket(server);

  server.listen(port, "0.0.0.0", () => {
    console.log(`Server & Socket.IO running on http://0.0.0.0:${port}`);
  });
  // Run automation engine every 15 minutes in background
  setInterval(() => {
    runAutomationCycle().catch(() => {});
  }, 15 * 60 * 1000);
}

module.exports = app;
