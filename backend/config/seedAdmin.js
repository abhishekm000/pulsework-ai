const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES } = require("./permissions");

const SINGLE_ADMIN_EMAIL = "admindas@gmail.com";
const SINGLE_ADMIN_PASSWORD = process.env.SINGLE_ADMIN_PASSWORD || "Admin123!@#";

const SUPER_ADMIN_EMAIL = "admin@gmail.com";
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || "Admin@12345";

const ensureAdminAccount = async ({
  email,
  password,
  name,
  role,
  jobTitle,
}) => {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== role || !existing.isActive || existing.status !== "active") {
      existing.role = role;
      existing.isActive = true;
      existing.status = "active";
      await existing.save();
    }
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({
    name,
    fullName: name,
    email,
    password: hashedPassword,
    role,
    status: "active",
    isActive: true,
    isEmailVerified: true,
    jobTitle,
    department: "Administration",
  });

  if (process.env.NODE_ENV !== "test") {
    console.log(`Seeded ${role} account: ${email}`);
  }
};

/**
 * Ensures the platform administrator and super_admin accounts exist in MongoDB.
 */
const ensureSingleAdmin = async () => {
  try {
    await ensureAdminAccount({
      email: SINGLE_ADMIN_EMAIL,
      password: SINGLE_ADMIN_PASSWORD,
      name: "Admin Das",
      role: ROLES.ADMIN,
      jobTitle: "Platform Administrator",
    });

    await ensureAdminAccount({
      email: SUPER_ADMIN_EMAIL,
      password: SUPER_ADMIN_PASSWORD,
      name: "admin",
      role: ROLES.SUPER_ADMIN,
      jobTitle: "Super Administrator",
    });
  } catch (err) {
    console.error("Failed to ensure admin accounts:", err.message);
  }
};

module.exports = {
  ensureSingleAdmin,
  SINGLE_ADMIN_EMAIL,
  SUPER_ADMIN_EMAIL,
};
