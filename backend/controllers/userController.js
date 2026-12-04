const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { pickAllowedFields } = require("../middleware/sanitizeMiddleware");

const ALLOWED_CREATE_FIELDS = ["fullName", "email", "password"];
const ALLOWED_UPDATE_FIELDS = ["fullName", "email", "password", "role"];

// GET /users - Retrieve all users (without password)
const getUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// GET /users/:id - Retrieve a user by ID (without password)
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json(user);
  } catch (error) {
    return next(error);
  }
};

// POST /users - Create a new user
const createUser = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body, ALLOWED_CREATE_FIELDS);
    const user = new User({ ...payload, role: "Member" });
    const savedUser = await user.save();

    // toJSON transform strips password automatically
    res.status(201).json(savedUser.toJSON());
  } catch (error) {
    next(error);
  }
};

// PUT /users/:id - Update an existing user
const updateUser = async (req, res, next) => {
  try {
    const updates = pickAllowedFields(req.body, ALLOWED_UPDATE_FIELDS);
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "No valid user fields provided for update" });
    }

    if (updates.password !== undefined) {
      if (typeof updates.password !== "string" || updates.password.length < 8) {
        return res
          .status(400)
          .json({ message: "Password must be at least 8 characters" });
      }
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(updates.password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json(updatedUser);
  } catch (error) {
    return next(error);
  }
};

// DELETE /users/:id - Delete a user
const deleteUser = async (req, res, next) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id).select(
      "-password"
    );
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ message: "User deleted successfully", user: deletedUser });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
