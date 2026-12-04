const path = require("path");

const validateImage = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Profile image is required");
      error.statusCode = 400;
      throw error;
    }

    const { fileTypeFromBuffer } = await import("file-type");
    const fileType = await fileTypeFromBuffer(req.file.buffer);
    const extension = path.extname(req.file.originalname).toLowerCase();

    const allowed = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
    };

    if (
      !fileType ||
      allowed[extension] !== fileType.mime ||
      req.file.mimetype !== fileType.mime
    ) {
      const error = new Error("Invalid profile image");
      error.statusCode = 400;
      throw error;
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = validateImage;
