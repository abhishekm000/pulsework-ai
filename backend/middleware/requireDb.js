const mongoose = require("mongoose");

const requireDb = (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message:
        "MongoDB Atlas is not connected yet. Whitelist your current IP address in MongoDB Atlas Network Access and verify backend/.env.",
    });
  }
  return next();
};

module.exports = requireDb;
