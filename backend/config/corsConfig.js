const cors = require("cors");

const allowedOrigin =
  process.env.CLIENT_URL ||
  process.env.CORS_ORIGIN ||
  process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173";

const corsConfig = cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (like Postman/curl with no Origin) and the authorized frontend origin
    if (!origin || origin === allowedOrigin) {
      return callback(null, true);
    }
    const corsError = new Error(`CORS policy blocked origin: ${origin}`);
    corsError.status = 403;
    return callback(corsError);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
});

module.exports = corsConfig;
