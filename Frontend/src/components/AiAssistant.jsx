import { useEffect, useState } from "react";
import {
  chatWithAi,
  confirmAiPlan,
  createConversation,
  deleteConversation,
  generateTaskSummary,
  getAiRecommendations,
  getConversations,
  planProjectWithAi,
  processAiDocument,
  updateConversation,
} from "../services/aiService";

const MAX_PROMPT_LENGTH = 2000;

function AiAssistant({ tasks = [], onTasksCreated }) {
  const [activeTab, setActiveTab] = useState("chat"); // "chat" | "planner" | "document" | "summarizer"

  // Chat state
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  // Planner state
  const [goalInput, setGoalInput] = useState("");
  const [planResult, setPlanResult] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState("");
  const [planSuccess, setPlanSuccess] = useState("");

  // Document intelligence state
  const [docMode, setDocMode] = useState("summarize");
  const [docInput, setDocInput] = useState("");
  const [docOutput, setDocOutput] = useState("");
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState("");

  // Task summarizer & recommendations state
  const [prompt, setPrompt] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [recLoading, setRecLoading] = useState(false);

  const loadConversations = async () => {
    try {
      const data = await getConversations();
      const list = data.conversations || [];
      setConversations(list);
      if (list.length > 0 && !activeConvId) {
        setActiveConvId(list[0]._id);
      }
    } catch {
      // ignore initial load error
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const activeConv = conversations.find((c) => c._id === activeConvId) || null;

  const handleNewChat = async () => {
    try {
      const data = await createConversation("New AI Conversation");
      setConversations((prev) => [data.conversation, ...prev]);
      setActiveConvId(data.conversation._id);
      setChatError("");
    } catch (err) {
      setChatError(err.response?.data?.message || "Could not create conversation.");
    }
  };

  const handleDeleteChat = async (id) => {
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
      }
    } catch {
      // ignore
    }
  };

  const handleRenameChat = async (id) => {
    const newTitle = window.prompt("Rename conversation:");
    if (!newTitle || !newTitle.trim()) return;
    try {
      const data = await updateConversation(id, { title: newTitle.trim() });
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? data.conversation : c))
      );
    } catch {
      // ignore
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatError("");
    setChatLoading(true);
    try {
      const data = await chatWithAi(chatInput.trim(), activeConvId);
      setChatInput("");
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === data.conversation._id);
        if (exists) {
          return prev.map((c) =>
            c._id === data.conversation._id ? data.conversation : c
          );
        }
        return [data.conversation, ...prev];
      });
      setActiveConvId(data.conversation._id);
    } catch (err) {
      setChatError(
        err.response?.data?.message ||
          "AI Chat failed. Check your AI provider key in backend/.env."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    setPlanError("");
    setPlanSuccess("");
    setPlanResult(null);
    setPlanLoading(true);
    try {
      const data = await planProjectWithAi(goalInput.trim());
      setPlanResult(data.plan);
    } catch (err) {
      setPlanError(err.response?.data?.message || "Failed to generate project plan.");
    } finally {
      setPlanLoading(false);
    }
  };

  const handleConfirmPlan = async () => {
    if (!planResult) return;
    setPlanLoading(true);
    setPlanError("");
    try {
      const res = await confirmAiPlan(planResult);
      setPlanSuccess(res.message || "Project and tasks saved to MongoDB!");
      setPlanResult(null);
      setGoalInput("");
      onTasksCreated?.();
    } catch (err) {
      setPlanError(err.response?.data?.message || "Failed to save confirmed plan.");
    } finally {
      setPlanLoading(false);
    }
  };

  const handleProcessDoc = async (e) => {
    e.preventDefault();
    if (!docInput.trim()) return;
    setDocError("");
    setDocOutput("");
    setDocLoading(true);
    try {
      const res = await processAiDocument(docMode, docInput.trim());
      setDocOutput(res.result || "");
    } catch (err) {
      setDocError(err.response?.data?.message || "Document processing failed.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleSelectTask = (taskId) => {
    setSelectedTaskId(taskId);
    setError("");
    setSummary("");
    const found = tasks.find((t) => t._id === taskId);
    if (found) {
      setPrompt([found.title, found.description].filter(Boolean).join(": ").slice(0, MAX_PROMPT_LENGTH));
    }
  };

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setError("Please enter a task description to summarize.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setSummary("");
      const result = await generateTaskSummary(prompt);
      setSummary(result.response || "");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate AI summary.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadRecommendations = async () => {
    setRecLoading(true);
    try {
      const res = await getAiRecommendations();
      setRecommendations(res.recommendations || "");
    } catch (err) {
      setRecommendations(err.response?.data?.message || "Could not load AI insights.");
    } finally {
      setRecLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* MODE TABS */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "chat", label: "✦ AI Chat" },
          { id: "planner", label: "⚡ AI Project Planner" },
          { id: "document", label: "📄 Document Intelligence" },
          { id: "summarizer", label: "📊 Summarizer & Insights" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === t.id
                ? "bg-[#FA8112] text-white shadow-sm"
                : "bg-white border border-[#F5E7C6] text-[#222222] hover:bg-[#F5E7C6]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CONVERSATIONAL AI CHAT */}
      {activeTab === "chat" && (
        <div className="grid lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl border border-[#F5E7C6] p-4 shadow-sm flex flex-col max-h-[540px]">
            <button
              type="button"
              onClick={handleNewChat}
              className="w-full py-2.5 rounded-xl bg-[#FA8112] text-white font-semibold text-sm hover:opacity-90 mb-4"
            >
              + New Chat
            </button>
            <div className="flex-1 overflow-y-auto space-y-2">
              {conversations.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">
                  No conversations yet.
                </p>
              ) : (
                conversations.map((c) => (
                  <div
                    key={c._id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      c._id === activeConvId
                        ? "bg-[#FAF3E1] border-[#FA8112] font-semibold"
                        : "border-gray-100 hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveConvId(c._id)}
                  >
                    <span className="truncate">{c.title}</span>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRenameChat(c._id);
                        }}
                        className="text-gray-500 hover:text-[#222222]"
                        title="Rename"
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(c._id);
                        }}
                        className="text-red-500 hover:text-red-700"
                        title="Delete"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm flex flex-col h-[540px]">
            <div className="border-b border-[#F5E7C6] pb-3 mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-[#222222]">
                  {activeConv?.title || "PulseWork AI Assistant"}
                </h2>
                <p className="text-xs text-gray-500">
                  Context-aware productivity assistant connected to your tasks
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {!activeConv || activeConv.messages.length === 0 ? (
                <div className="text-center text-gray-400 text-sm py-16">
                  Ask anything — e.g. &ldquo;Which tasks should I prioritize today?&rdquo; or &ldquo;Help me plan my week.&rdquo;
                </div>
              ) : (
                activeConv.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl text-sm whitespace-pre-wrap max-w-[85%] ${
                      m.role === "user"
                        ? "ml-auto bg-[#FA8112] text-white"
                        : "bg-[#FAF3E1] text-[#222222]"
                    }`}
                  >
                    {m.content}
                  </div>
                ))
              )}
            </div>

            {chatError && (
              <p className="text-xs text-red-600 mt-2">{chatError}</p>
            )}

            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask PulseWork AI..."
                className="flex-1 rounded-xl border border-[#F5E7C6] px-4 py-3 text-sm outline-none focus:border-[#FA8112]"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-6 py-3 rounded-xl bg-[#222222] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {chatLoading ? "Thinking..." : "Send"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: AI PROJECT & TASK PLANNER */}
      {activeTab === "planner" && (
        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              AI Project & Task Breakdown
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Describe a goal (e.g., &ldquo;I need to complete my cybersecurity project in 10 days&rdquo;). AI will generate a structured plan and ask for your confirmation before saving.
            </p>
          </div>

          {planError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {planError}
            </div>
          )}
          {planSuccess && (
            <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
              {planSuccess}
            </div>
          )}

          <form onSubmit={handleGeneratePlan} className="space-y-4">
            <textarea
              rows="3"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="e.g., I need to launch a new mobile onboarding flow in 10 days..."
              className="w-full rounded-xl border border-[#F5E7C6] px-4 py-3 text-sm outline-none focus:border-[#FA8112]"
            />
            <button
              type="submit"
              disabled={planLoading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white text-sm font-bold disabled:opacity-60"
            >
              {planLoading ? "Generating Plan..." : "⚡ Generate Project Plan"}
            </button>
          </form>

          {planResult && (
            <div className="rounded-2xl border border-[#FA8112]/40 bg-[#FAF3E1]/50 p-5 space-y-4">
              <div>
                <h3 className="font-bold text-lg text-[#222222]">
                  {planResult.projectName}
                </h3>
                <p className="text-sm text-gray-600 mt-1">{planResult.summary}</p>
              </div>
              <div className="space-y-2">
                {planResult.tasks.map((t, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-white border border-[#F5E7C6] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#222222]">
                        {t.title}
                      </p>
                      <p className="text-xs text-gray-500">{t.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        {t.priority}
                      </span>
                      <span className="text-gray-600">{t.dueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleConfirmPlan}
                  disabled={planLoading}
                  className="px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700"
                >
                  ✓ Confirm & Save Project + Tasks
                </button>
                <button
                  type="button"
                  onClick={() => setPlanResult(null)}
                  className="px-5 py-2.5 rounded-xl bg-white border border-gray-300 text-sm font-semibold"
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DOCUMENT INTELLIGENCE */}
      {activeTab === "document" && (
        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              AI Document Intelligence
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Summarize documents, extract action points, draft emails, or convert meeting notes into tasks.
            </p>
          </div>

          <form onSubmit={handleProcessDoc} className="space-y-4">
            <select
              value={docMode}
              onChange={(e) => setDocMode(e.target.value)}
              className="w-full sm:w-72 rounded-xl border border-[#F5E7C6] px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
            >
              <option value="summarize">Summarize Text</option>
              <option value="extract_points">Extract Key Points</option>
              <option value="rewrite">Rewrite Professionally</option>
              <option value="email">Generate Professional Email</option>
              <option value="meeting_summary">Meeting Summary</option>
              <option value="notes_to_tasks">Convert Notes to Tasks</option>
            </select>

            <textarea
              rows="6"
              value={docInput}
              onChange={(e) => setDocInput(e.target.value)}
              placeholder="Paste notes, meeting transcript, or draft text here..."
              className="w-full rounded-xl border border-[#F5E7C6] px-4 py-3 text-sm outline-none focus:border-[#FA8112]"
            />

            <button
              type="submit"
              disabled={docLoading}
              className="px-6 py-3 rounded-xl bg-[#FA8112] text-white text-sm font-bold disabled:opacity-60"
            >
              {docLoading ? "Processing..." : "Run AI Tool"}
            </button>
          </form>

          {docError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {docError}
            </div>
          )}
          {docOutput && (
            <div className="rounded-2xl border border-[#F5E7C6] bg-[#FAF3E1]/60 p-5 text-sm whitespace-pre-wrap text-[#222222]">
              {docOutput}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TASK SUMMARIZER & WORKLOAD INSIGHTS */}
      {activeTab === "summarizer" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-[#222222]">AI Task Summarizer</h2>
            <form onSubmit={handleSummarize} className="space-y-4">
              {tasks.length > 0 && (
                <select
                  value={selectedTaskId}
                  onChange={(e) => handleSelectTask(e.target.value)}
                  className="w-full rounded-xl border border-[#F5E7C6] px-4 py-2.5 text-sm"
                >
                  <option value="">-- Choose a task --</option>
                  {tasks.map((task) => (
                    <option key={task._id} value={task._id}>
                      {task.title} ({task.status})
                    </option>
                  ))}
                </select>
              )}
              <textarea
                rows="4"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={MAX_PROMPT_LENGTH}
                placeholder="Paste a task description..."
                className="w-full rounded-xl border border-[#F5E7C6] px-4 py-3 text-sm outline-none focus:border-[#FA8112]"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-[#FA8112] text-white text-sm font-bold disabled:opacity-60"
              >
                {loading ? "Summarizing..." : "✦ Summarize Task"}
              </button>
            </form>
            {error && <p className="text-xs text-red-600">{error}</p>}
            {summary && (
              <div className="p-4 rounded-xl bg-[#FAF3E1]/70 text-sm text-[#222222] whitespace-pre-wrap">
                {summary}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#222222]">
                Productivity Recommendations
              </h2>
              <button
                type="button"
                onClick={handleLoadRecommendations}
                disabled={recLoading}
                className="px-4 py-2 rounded-xl bg-[#222222] text-white text-xs font-semibold disabled:opacity-60"
              >
                {recLoading ? "Analyzing..." : "Analyze My Workload"}
              </button>
            </div>
            <p className="text-sm text-gray-500">
              Get AI-powered prioritization and deadline conflict recommendations based on your live tasks.
            </p>
            {recommendations && (
              <div className="p-4 rounded-xl bg-[#FAF3E1]/70 text-sm text-[#222222] whitespace-pre-wrap">
                {recommendations}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default AiAssistant;
