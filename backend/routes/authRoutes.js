const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const profileUpload = require("../middleware/profileUploadMiddleware");
const {
  validateImage,
  validateOptionalImage,
} = require("../middleware/imageValidationMiddleware");
const { protect } = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  deleteAccountSchema,
  verifyEmailSchema,
  validateBody,
} = require("../middleware/validationMiddleware");
const authController = require("../controllers/authController");

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many sensitive requests. Please try again later.",
  },
});

// Public auth routes
router.post(
  "/register",
  authLimiter,
  profileUpload.single("profileImage"),
  validateOptionalImage,
  validateBody(registerSchema),
  authController.register
);

router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login
);

router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);

router.post(
  "/verify-email",
  strictAuthLimiter,
  validateBody(verifyEmailSchema),
  authController.verifyEmail
);
router.get("/verify-email/:token", strictAuthLimiter, authController.verifyEmail);

router.post(
  "/forgot-password",
  strictAuthLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  strictAuthLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword
);

// Protected auth & profile routes
router.use(protect);

router.get("/me", authController.getMe);
router.post("/logout-all", authController.logoutAll);
router.post("/resend-verification", strictAuthLimiter, authController.resendVerification);
router.put("/profile", validateBody(updateProfileSchema), authController.updateProfile);
router.post(
  "/profile/avatar",
  profileUpload.single("profileImage"),
  validateImage,
  authController.uploadAvatar
);
router.put(
  "/change-password",
  strictAuthLimiter,
  validateBody(changePasswordSchema),
  authController.changePassword
);
router.delete(
  "/account",
  strictAuthLimiter,
  validateBody(deleteAccountSchema),
  authController.deleteAccount
);
router.get("/sessions", authController.getSessions);
router.delete("/sessions/:sessionId", validateObjectId, authController.revokeSession);
router.get("/login-history", authController.getLoginHistory);

module.exports = router;
