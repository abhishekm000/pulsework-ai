const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const AutomationRule = require("../models/AutomationRule");
const AutomationLog = require("../models/AutomationLog");
const { runAutomationCycle } = require("../services/automationEngine");

router.use(protect, adminOnly);

router.get("/rules", async (_req, res, next) => {
  try {
    const rules = await AutomationRule.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, rules });
  } catch (error) {
    next(error);
  }
});

router.post("/rules", async (req, res, next) => {
  try {
    const { name, trigger, action, hoursBeforeDeadline, enabled } = req.body;
    if (!name || !trigger || !action) {
      return res.status(400).json({
        success: false,
        message: "Name, trigger, and action are required.",
      });
    }
    const rule = await AutomationRule.create({
      name: String(name).trim(),
      trigger,
      action,
      hoursBeforeDeadline: hoursBeforeDeadline || 24,
      enabled: enabled !== undefined ? Boolean(enabled) : true,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, rule });
  } catch (error) {
    next(error);
  }
});

router.patch("/rules/:id", validateObjectId, async (req, res, next) => {
  try {
    const rule = await AutomationRule.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!rule) {
      return res.status(404).json({ success: false, message: "Rule not found." });
    }
    res.json({ success: true, rule });
  } catch (error) {
    next(error);
  }
});

router.delete("/rules/:id", validateObjectId, async (req, res, next) => {
  try {
    const deleted = await AutomationRule.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Rule not found." });
    }
    res.json({ success: true, message: "Rule deleted." });
  } catch (error) {
    next(error);
  }
});

router.post("/run", async (_req, res, next) => {
  try {
    const results = await runAutomationCycle();
    res.json({ success: true, results });
  } catch (error) {
    next(error);
  }
});

router.get("/logs", async (_req, res, next) => {
  try {
    const logs = await AutomationLog.find().sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, logs });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
