const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const profileUpload = require("../middleware/profileUploadMiddleware");
const validateImage = require("../middleware/imageValidationMiddleware");
const { protect } = require("../middleware/authMiddleware");
const {
  registerSchema,
  loginSchema,
  validateBody,
} = require("../middleware/validationMiddleware");
const authController = require("../controllers/authController");

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Register
router.post(
  "/register",
  authLimiter,
  profileUpload.single("profileImage"),
  validateImage,
  validateBody(registerSchema),
  authController.register
);

// Login
router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login
);

// Logout
router.post("/logout", authController.logout);

// Current logged-in user
router.get("/me", protect, authController.getMe);

module.exports = router;
