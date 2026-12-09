const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const teamController = require("../controllers/teamController");

router.use(protect);

// Both Admin & Employee can view teams (Admin sees all; Employee sees their own teams)
router.get("/", teamController.getTeams);

// Admin-only team & team-task management
router.post("/", adminOnly, teamController.createTeam);
router.put("/:id", adminOnly, validateObjectId, teamController.updateTeam);
router.delete("/:id", adminOnly, validateObjectId, teamController.deleteTeam);
router.post("/:id/tasks", adminOnly, validateObjectId, teamController.assignTeamTask);

module.exports = router;
