const multer = require("multer");

const errorHandler = (err, _req, res, _next) => {
  if (!err) return;

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
  }

  if (err instanceof multer.MulterError) {
    let message = "File upload validation failed";
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File size must not exceed 2 MB";
    } else if (err.code === "LIMIT_FILE_COUNT") {
      message = "Only one file is allowed";
    }
    return res.status(400).json({ success: false, message });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "File size must not exceed 2 MB",
    });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || "Validation failed",
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "record";
    return res.status(409).json({
      success: false,
      message: `A record with this ${duplicateField} already exists`,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
    });
  }

  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal Server Error" : err.message || "Request failed",
  });
};

module.exports = errorHandler;
