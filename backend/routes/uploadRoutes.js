const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const requireDb = require("../middleware/requireDb");
const {
  getFiles,
  uploadFile,
  deleteFile,
} = require("../controllers/uploadController");

router.use(requireDb);
router.get("/", getFiles);
router.post("/", upload.single("file"), uploadFile);
router.delete("/:id", deleteFile);

module.exports = router;
