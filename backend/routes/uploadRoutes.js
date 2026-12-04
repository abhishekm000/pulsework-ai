const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const requireDb = require("../middleware/requireDb");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  getFiles,
  uploadFile,
  deleteFile,
} = require("../controllers/uploadController");

router.use(requireDb);
router.use(protect, adminOnly);
router.get("/", getFiles);
router.post("/", upload.single("file"), uploadFile);
router.delete("/:id", deleteFile);

module.exports = router;
