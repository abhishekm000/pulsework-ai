const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const collaborationController = require("../controllers/collaborationController");

router.use(protect);

router.get("/tasks/:id/comments", validateObjectId, collaborationController.getTaskComments);
router.post("/tasks/:id/comments", validateObjectId, collaborationController.addTaskComment);
router.get("/calendar", collaborationController.getCalendarFeed);
router.post("/calendar", collaborationController.createCalendarEvent);
router.delete("/calendar/:id", validateObjectId, collaborationController.deleteCalendarEvent);

module.exports = router;
