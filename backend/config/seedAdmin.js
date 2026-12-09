const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES } = require("./permissions");

const SINGLE_ADMIN_EMAIL = "admindas@gmail.com";
const SINGLE_ADMIN_PASSWORD = process.env.SINGLE_ADMIN_PASSWORD || "Admin123!@#";

/**
 * Ensures the single platform administrator account exists in MongoDB.
 */
const ensureSingleAdmin = async () => {
  try {
    const existing = await User.findOne({ email: SINGLE_ADMIN_EMAIL });
    if (existing) {
      if (existing.role !== ROLES.ADMIN) {
        existing.role = ROLES.ADMIN;
        existing.isActive = true;
        existing.status = "active";
        await existing.save();
      }
      return;
    }

    const hashedPassword = await bcrypt.hash(SINGLE_ADMIN_PASSWORD, 10);
    await User.create({
      name: "Admin Das",
      fullName: "Admin Das",
      email: SINGLE_ADMIN_EMAIL,
      password: hashedPassword,
      role: ROLES.ADMIN,
      status: "active",
      isActive: true,
      isEmailVerified: true,
      jobTitle: "Platform Administrator",
      department: "Administration",
    });

    if (process.env.NODE_ENV !== "test") {
      console.log(`Single admin ensured: ${SINGLE_ADMIN_EMAIL}`);
    }
  } catch (err) {
    console.error("Failed to ensure single admin:", err.message);
  }
};

module.exports = { ensureSingleAdmin, SINGLE_ADMIN_EMAIL };
