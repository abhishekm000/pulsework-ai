const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const projectController = require("../controllers/projectController");

router.use(protect);

router.get("/", projectController.getProjects);
router.post("/", projectController.createProject);
router.put("/:id", validateObjectId, projectController.updateProject);
router.delete("/:id", validateObjectId, projectController.deleteProject);

module.exports = router;
