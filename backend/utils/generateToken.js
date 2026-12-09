const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const generateAccessToken = (userId, role, sessionId = null) => {
  const payload = { id: userId, role };
  if (sessionId) payload.sid = sessionId;

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    issuer: "pulseworks-api",
    audience: "pulseworks-client",
  });
};

const generateRefreshToken = () => {
  return crypto.randomBytes(48).toString("hex");
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
};

const generateVerificationToken = () => {
  const raw = crypto.randomBytes(32).toString("hex");
  const hash = hashToken(raw);
  return { raw, hash };
};

module.exports = generateAccessToken;
module.exports.generateAccessToken = generateAccessToken;
module.exports.generateRefreshToken = generateRefreshToken;
module.exports.hashToken = hashToken;
module.exports.generateVerificationToken = generateVerificationToken;
