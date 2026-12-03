const express = require("express");
const router = express.Router();
const validateObjectId = require("../middleware/validateObjectId");
const requireDb = require("../middleware/requireDb");
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

router.use(requireDb);
router.get("/", getUsers);
router.get("/:id", validateObjectId, getUserById);
router.post("/", createUser);
router.put("/:id", validateObjectId, updateUser);
router.delete("/:id", validateObjectId, deleteUser);

module.exports = router;
