const express = require("express");
const rateLimit = require("express-rate-limit");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
  generateResponse,
  getConversations,
  createConversation,
  updateConversation,
  deleteConversation,
  chatWithAi,
  planProjectWithAi,
  confirmAiPlan,
  processDocument,
  getProductivityRecommendations,
  getAiConfig,
  updateAiConfig,
} = require("../controllers/aiController");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again later.",
  },
});

router.use(protect);

router.post("/generate", aiLimiter, generateResponse);
router.get("/conversations", getConversations);
router.post("/conversations", createConversation);
router.patch("/conversations/:id", validateObjectId, updateConversation);
router.delete("/conversations/:id", validateObjectId, deleteConversation);
router.post("/chat", aiLimiter, chatWithAi);
router.post("/plan-project", aiLimiter, planProjectWithAi);
router.post("/confirm-plan", confirmAiPlan);
router.post("/document", aiLimiter, processDocument);
router.get("/recommendations", aiLimiter, getProductivityRecommendations);

router.get("/config", adminOnly, getAiConfig);
router.put("/config", adminOnly, updateAiConfig);

module.exports = router;
