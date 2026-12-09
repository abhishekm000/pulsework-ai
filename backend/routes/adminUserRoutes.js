const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  getAdminOverview,
  getAuditLogs,
  getTaskLogs,
} = require("../controllers/adminUserController");

// All routes below require a valid login and admin role
router.use(protect);
router.use(adminOnly);

router.get("/overview", getAdminOverview);
router.get("/logs/audit", getAuditLogs);
router.get("/logs/tasks", getTaskLogs);
router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.post("/", createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
router.patch("/:id/status", updateUserStatus);

module.exports = router;
