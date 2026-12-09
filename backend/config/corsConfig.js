const cors = require("cors");

const rawOrigins = [
  process.env.CLIENT_URL,
  process.env.CORS_ORIGIN,
  process.env.FRONTEND_ORIGIN,
  "http://localhost:5173",
]
  .filter(Boolean)
  .join(",");

const allowedOrigins = [
  ...new Set(
    rawOrigins
      .split(",")
      .map((o) => o.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  ),
];

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, "");
  return allowedOrigins.includes(normalized);
};

const corsConfig = cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    const corsError = new Error(`CORS policy blocked origin: ${origin}`);
    corsError.status = 403;
    return callback(corsError);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-timezone"],
  credentials: true,
});

module.exports = corsConfig;
module.exports.allowedOrigins = allowedOrigins;
module.exports.isOriginAllowed = isOriginAllowed;
