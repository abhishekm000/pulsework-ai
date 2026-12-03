const Task = require("../models/Task");
const { pickAllowedFields } = require("../middleware/sanitizeMiddleware");

const ALLOWED_TASK_FIELDS = [
  "title",
  "description",
  "assignedTo",
  "priority",
  "dueDate",
  "status",
];

// GET /tasks - Retrieve all tasks
const getTasks = async (_req, res, next) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// GET /tasks/:id - Retrieve a task by ID
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    return res.json(task);
  } catch (error) {
    return next(error);
  }
};

// POST /tasks - Create a new task
const createTask = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body, ALLOWED_TASK_FIELDS);
    const task = new Task(payload);
    const savedTask = await task.save();
    res.status(201).json(savedTask);
  } catch (error) {
    next(error);
  }
};

// PUT /tasks/:id - Update an existing task
const updateTask = async (req, res, next) => {
  try {
    const updates = pickAllowedFields(req.body, ALLOWED_TASK_FIELDS);
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "No valid task fields provided for update" });
    }

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.json(updatedTask);
  } catch (error) {
    return next(error);
  }
};

// DELETE /tasks/:id - Delete a task
const deleteTask = async (req, res, next) => {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);
    if (!deletedTask) {
      return res.status(404).json({ message: "Task not found" });
    }
    return res.json({ message: "Task deleted successfully", task: deletedTask });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
