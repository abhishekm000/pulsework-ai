const express = require("express");
const router = express.Router();
const validateObjectId = require("../middleware/validateObjectId");
const requireDb = require("../middleware/requireDb");
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} = require("../controllers/taskController");

router.use(requireDb);
router.get("/", getTasks);
router.get("/:id", validateObjectId, getTaskById);
router.post("/", createTask);
router.put("/:id", validateObjectId, updateTask);
router.delete("/:id", validateObjectId, deleteTask);

module.exports = router;
