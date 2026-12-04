const multer = require("multer");
const path = require("path");

const storage = multer.memoryStorage();
const allowedExtensions = [".jpg", ".jpeg", ".png"];
const allowedMimeTypes = ["image/jpeg", "image/png"];

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (
    allowedExtensions.includes(extension) &&
    allowedMimeTypes.includes(file.mimetype)
  ) {
    return cb(null, true);
  }

  const error = new Error("Only JPG, JPEG and PNG images are allowed");
  error.statusCode = 400;
  cb(error);
};

const profileUpload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
  fileFilter,
});

module.exports = profileUpload;
