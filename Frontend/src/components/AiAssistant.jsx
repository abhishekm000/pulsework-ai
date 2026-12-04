import { useState } from "react";
import { generateTaskSummary } from "../services/aiService";

const MAX_PROMPT_LENGTH = 2000;

function AiAssistant({ tasks = [] }) {
  const [prompt, setPrompt] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSelectTask = (taskId) => {
    setSelectedTaskId(taskId);
    setError("");
    setSummary("");
    setCopied(false);

    if (!taskId) {
      return;
    }

    const found = tasks.find((t) => t._id === taskId);
    if (found) {
      const taskText = [found.title, found.description]
        .filter(Boolean)
        .join(": ");
      setPrompt(taskText.slice(0, MAX_PROMPT_LENGTH));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!prompt.trim()) {
      setError("Please enter a task description to summarize.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSummary("");
      setCopied(false);

      const result = await generateTaskSummary(prompt);
      setSummary(result.response || "");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to generate AI summary. Make sure the backend server and Gemini API key are configured."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be unavailable in restricted contexts
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 md:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FA8112]">
              Gemini AI Integration
            </p>
            <h2 className="text-2xl font-bold text-[#222222] mt-1">
              AI Task Summarizer
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Paste any detailed task description or pick an existing task to
              generate a concise 2–3 sentence summary.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {tasks.length > 0 && (
            <div>
              <label
                htmlFor="ai-task-select"
                className="block text-sm font-semibold text-[#222222] mb-2"
              >
                Load from existing task (optional)
              </label>
              <select
                id="ai-task-select"
                value={selectedTaskId}
                onChange={(e) => handleSelectTask(e.target.value)}
                className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/40 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112] focus:ring-2 focus:ring-[#FA8112]/20"
              >
                <option value="">-- Choose a task to load --</option>
                {tasks.map((task) => (
                  <option key={task._id} value={task._id}>
                    {task.title} ({task.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="ai-prompt"
                className="text-sm font-semibold text-[#222222]"
              >
                Task description or prompt
              </label>
              <span className="text-xs text-gray-500">
                {prompt.length}/{MAX_PROMPT_LENGTH} characters
              </span>
            </div>

            <textarea
              id="ai-prompt"
              rows="5"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Paste a detailed task description here to summarize it with Gemini AI..."
              maxLength={MAX_PROMPT_LENGTH}
              className="w-full rounded-xl border border-[#F5E7C6] bg-white px-4 py-3 text-sm text-[#222222] outline-none transition placeholder:text-gray-400 focus:border-[#FA8112] focus:ring-2 focus:ring-[#FA8112]/20 resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setPrompt("");
                setSelectedTaskId("");
                setSummary("");
                setError("");
                setCopied(false);
              }}
              disabled={loading || (!prompt && !summary && !error)}
              className="px-4 py-2.5 rounded-xl bg-[#FAF3E1] text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6] transition disabled:opacity-50"
            >
              Clear
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white text-sm font-bold shadow-md hover:opacity-90 transition disabled:opacity-60"
            >
              {loading ? "Generating Summary..." : "✦ Generate AI Summary"}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {summary && (
          <div className="mt-6 rounded-2xl border border-[#F5E7C6] bg-[#FAF3E1]/70 p-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#FA8112]">
                ✦ Gemini AI Summary
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#F5E7C6] text-xs font-semibold text-[#222222] hover:bg-[#F5E7C6] transition"
              >
                {copied ? "Copied ✓" : "Copy Summary"}
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#222222] whitespace-pre-wrap">
              {summary}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default AiAssistant;
