const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cookieParser = require("cookie-parser");

const employeeRoutes = require("./routes/employeeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const userRoutes = require("./routes/userRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const authRoutes = require("./routes/authRoutes");
const adminUserRoutes = require("./routes/adminUserRoutes");
const aiRoutes = require("./routes/aiRoutes");

const helmetConfig = require("./config/helmetConfig");
const corsConfig = require("./config/corsConfig");
const connectDB = require("./config/dbConfig");
const { sanitizeInputs } = require("./middleware/sanitizeMiddleware");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

// Connect to MongoDB Atlas (pulseworksDB)
connectDB();

// Security & CORS middleware (applied before API routes)
app.use(helmetConfig);
app.use(corsConfig);

// Body parsing, cookies & input sanitization
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeInputs);

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check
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

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Centralized error handler
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
