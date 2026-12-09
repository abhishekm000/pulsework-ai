const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");

const { SINGLE_ADMIN_EMAIL } = require("../config/seedAdmin");

describe("Phase 2: Single Admin & Bcrypt 10 Rounds", () => {
  it("configures single admin email as admindas@gmail.com", () => {
    assert.equal(SINGLE_ADMIN_EMAIL, "admindas@gmail.com");
  });

  it("hashes passwords with bcryptjs 10 rounds", async () => {
    const hash = await bcrypt.hash("Admin123!@#", 10);
    assert.ok(hash.startsWith("$2a$10$") || hash.startsWith("$2b$10$"));
    assert.equal(await bcrypt.compare("Admin123!@#", hash), true);
  });
});

describe("Phase 2: Task Ownership & Delete Rules", () => {
  it("prevents employee from deleting admin-created tasks via deleteTask controller", async () => {
    const Task = require("../models/Task");
    const { deleteTask } = require("../controllers/taskController");

    const origFindById = Task.findById;
    Task.findById = async () => ({
      _id: "507f1f77bcf86cd799439011",
      title: "Admin Assigned Task",
      createdBy: "507f1f77bcf86cd799439099",
      createdByRole: "admin",
      assignedUserId: "507f1f77bcf86cd799439022",
      deleteOne: async () => {},
    });

    let statusCode = 200;
    let body = null;
    const req = {
      params: { id: "507f1f77bcf86cd799439011" },
      user: { _id: "507f1f77bcf86cd799439022", role: "user", email: "emp@test.com" },
    };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    try {
      await deleteTask(req, res, () => {});
      assert.equal(statusCode, 403);
      assert.equal(body.success, false);
    } finally {
      Task.findById = origFindById;
    }
  });

  it("prevents employee from updating another employee's task", async () => {
    const Task = require("../models/Task");
    const { updateTask } = require("../controllers/taskController");

    const origFindById = Task.findById;
    Task.findById = async () => ({
      _id: "507f1f77bcf86cd799439012",
      title: "Other Employee Task",
      createdBy: "507f1f77bcf86cd799439088",
      createdByRole: "user",
      assignedUserId: "507f1f77bcf86cd799439088",
      assignedTo: "Other Employee",
    });

    let statusCode = 200;
    let body = null;
    const req = {
      params: { id: "507f1f77bcf86cd799439012" },
      body: { status: "Completed" },
      user: {
        _id: "507f1f77bcf86cd799439022",
        role: "user",
        name: "Alice",
        email: "alice@test.com",
      },
    };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    try {
      await updateTask(req, res, () => {});
      assert.equal(statusCode, 403);
      assert.equal(body.success, false);
    } finally {
      Task.findById = origFindById;
    }
  });
});
