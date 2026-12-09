const path = require("path");

const checkImageBuffer = async (file) => {
  const { fileTypeFromBuffer } = await import("file-type");
  const fileType = await fileTypeFromBuffer(file.buffer);
  const extension = path.extname(file.originalname).toLowerCase();

  const allowed = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };

  if (
    !fileType ||
    allowed[extension] !== fileType.mime ||
    file.mimetype !== fileType.mime
  ) {
    const error = new Error("Invalid profile image. Allowed: JPG, PNG, WEBP.");
    error.statusCode = 400;
    throw error;
  }
};

const validateImage = async (req, _res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Profile image is required");
      error.statusCode = 400;
      throw error;
    }

    await checkImageBuffer(req.file);
    next();
  } catch (error) {
    next(error);
  }
};

const validateOptionalImage = async (req, _res, next) => {
  try {
    if (!req.file) {
      return next();
    }
    await checkImageBuffer(req.file);
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = validateImage;
module.exports.validateImage = validateImage;
module.exports.validateOptionalImage = validateOptionalImage;
