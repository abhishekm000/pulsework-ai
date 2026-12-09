const { z } = require("zod");

const passwordRule = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number")
  .regex(/[^A-Za-z0-9]/, "Include at least one special character");

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(50, "Name cannot exceed 50 characters")
      .optional(),
    fullName: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(50, "Name cannot exceed 50 characters")
      .optional(),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .transform((value) => value.toLowerCase()),
    password: passwordRule,
  })
  .refine((data) => Boolean(data.name || data.fullName), {
    message: "Name is required",
    path: ["name"],
  });

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required"),
  role: z.enum(["user", "admin", "super_admin"]).optional(),
});

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .transform((value) => value.toLowerCase()),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Reset token is required"),
  password: passwordRule,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordRule,
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  phone: z.string().trim().max(30).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(500).optional(),
  timezone: z.string().trim().max(100).optional(),
  language: z.string().trim().max(20).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  notificationPreferences: z
    .object({
      inApp: z.boolean().optional(),
      email: z.boolean().optional(),
      taskAssigned: z.boolean().optional(),
      deadlineApproaching: z.boolean().optional(),
      taskOverdue: z.boolean().optional(),
      mentions: z.boolean().optional(),
      announcements: z.boolean().optional(),
      aiRecommendations: z.boolean().optional(),
    })
    .optional(),
  privacySettings: z
    .object({
      showOnlineStatus: z.boolean().optional(),
      showEmailToTeam: z.boolean().optional(),
    })
    .optional(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password confirmation is required"),
});

const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, "Verification token is required"),
});

const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error.issues[0]?.message || "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    req.body = result.data;
    next();
  };
};

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  deleteAccountSchema,
  verifyEmailSchema,
  validateBody,
};
