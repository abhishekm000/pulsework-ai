const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const validateObjectId = require("../middleware/validateObjectId");
const requireDb = require("../middleware/requireDb");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

const userRegistrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

router.use(requireDb);
router.post("/", userRegistrationLimiter, createUser);
router.use(protect, adminOnly);
router.get("/", getUsers);
router.get("/:id", validateObjectId, getUserById);
router.put("/:id", validateObjectId, updateUser);
router.delete("/:id", validateObjectId, deleteUser);

module.exports = router;
