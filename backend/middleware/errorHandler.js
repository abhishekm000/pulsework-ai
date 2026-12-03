const errorHandler = (err, _req, res, _next) => {
  if (!err) return;

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "File size must not exceed 2 MB" });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      message: messages[0] || "Validation failed",
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "record";
    return res.status(409).json({
      message: `A record with this ${duplicateField} already exists`,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  const status = err.status || 500;
  return res.status(status).json({
    message: err.message || "Internal server error",
  });
};

module.exports = errorHandler;
