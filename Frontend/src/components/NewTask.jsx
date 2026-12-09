import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTask } from "../services/taskService";
import { getAdminEmployees } from "../services/adminService";
import { generateTaskSummary } from "../services/aiService";
import { taskSchema } from "../schemas/validationSchemas";
import { useAuth } from "../context/AuthContext";
import api from "../config/api";
import FileUpload from "./FileUpload";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-[#222222]/15 bg-white px-4 py-3 text-[#222222] outline-none transition placeholder:text-[#222222]/40 focus:border-[#FA8112] focus:ring-2 focus:ring-[#FA8112]/20";

function NewTask({ onGoToDashboard, onTaskCreated }) {
  const { user, isAdmin } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [createdTask, setCreatedTask] = useState(null);
  const [users, setUsers] = useState([]);
  const [attachedFile, setAttachedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [filesReloadKey, setFilesReloadKey] = useState(0);
  const [aiSummarizing, setAiSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [aiError, setAiError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      assignedTo: isAdmin ? "" : user?.name || user?.email || "",
      priority: "Medium",
      dueDate: "",
      status: "Pending",
    },
  });

  useEffect(() => {
    if (!isAdmin) {
      setValue("assignedTo", user?.name || user?.email || "");
      return;
    }

    let active = true;
    getAdminEmployees({ limit: 100 })
      .then((res) => {
        if (active) setUsers((res.users || []).filter((u) => u.role === "user"));
      })
      .catch(() => {
        // Users dropdown suggestions are optional
      });

    return () => {
      active = false;
    };
  }, [isAdmin, user, setValue]);

  const onSubmit = async (taskData) => {
    if (attachedFile && attachedFile.size > MAX_FILE_SIZE) {
      setFileError("File size must not exceed 2 MB.");
      return;
    }

    setSubmitting(true);
    setApiError(null);
    setFileError(null);
    setCreatedTask(null);

    try {
      const savedTask = await createTask({
        title: taskData.title,
        description: taskData.description,
        assignedTo: taskData.assignedTo,
        priority: taskData.priority,
        dueDate: taskData.dueDate,
        status: taskData.status,
      });

      if (attachedFile) {
        const formData = new FormData();
        formData.append("file", attachedFile);
        await api.post("/upload", formData, { timeout: 60000 });
        setAttachedFile(null);
        setFilesReloadKey((prev) => prev + 1);
      }

      setCreatedTask(savedTask);
      setAiSummary("");
      setAiError(null);
      reset({
        priority: "Medium",
        status: "Pending",
        assignedTo: isAdmin ? "" : user?.name || user?.email || "",
      });
      onTaskCreated?.(savedTask);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          "Failed to create task. Ensure backend and MongoDB Atlas are running."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiSummarize = async () => {
    const description = getValues("description")?.trim();
    const title = getValues("title")?.trim();
    const textToSummarize = description || title;

    if (!textToSummarize) {
      setAiError("Enter a task description first to summarize with AI.");
      setAiSummary("");
      return;
    }

    setAiSummarizing(true);
    setAiError(null);
    setAiSummary("");

    try {
      const result = await generateTaskSummary(textToSummarize);
      setAiSummary(result.response || "");
    } catch (err) {
      setAiError(
        err.response?.data?.message ||
          "Failed to generate AI summary. Check backend and Gemini API key."
      );
    } finally {
      setAiSummarizing(false);
    }
  };

  const errorMessage = (message) => (
    <p className="mt-1 text-sm text-red-700" role="alert">
      {message}
    </p>
  );

  return (
    <main className="px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#FA8112]">
            Pulsework workspace
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Create a new task
          </h1>
          <p className="mt-3 text-[#222222]/65">
            Add the details below to save a task directly to MongoDB Atlas.
          </p>
        </header>

        {apiError && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
          >
            {apiError}
          </div>
        )}

        {createdTask && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="text-sm text-green-800">
              <p className="font-bold">Task saved to MongoDB Atlas</p>
              <p className="mt-1">
                &ldquo;{createdTask.title}&rdquo; assigned to{" "}
                {createdTask.assignedTo}.
              </p>
            </div>

            {onGoToDashboard && (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="shrink-0 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800 transition"
              >
                View in Dashboard →
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="rounded-3xl border border-[#222222]/5 bg-white p-6 shadow-xl shadow-[#222222]/5 sm:p-9"
          noValidate
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="title" className="font-semibold">
                Task title <span className="text-[#FA8112]">*</span>
              </label>
              <input
                id="title"
                type="text"
                placeholder="e.g. Prepare the launch plan"
                className={fieldClassName}
                aria-invalid={Boolean(errors.title)}
                {...register("title", {
                  required: "Enter a task title.",
                  minLength: {
                    value: 2,
                    message: "Title must be at least 2 characters.",
                  },
                })}
              />
              {errors.title && errorMessage(errors.title.message)}
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="description" className="font-semibold">
                  Description <span className="text-[#FA8112]">*</span>
                </label>

                <button
                  type="button"
                  onClick={handleAiSummarize}
                  disabled={aiSummarizing}
                  className="rounded-lg bg-[#FAF3E1] px-3 py-1.5 text-xs font-bold text-[#FA8112] hover:bg-[#F5E7C6] transition disabled:opacity-60"
                >
                  {aiSummarizing ? "Summarizing..." : "✦ AI Summarize"}
                </button>
              </div>
              <textarea
                id="description"
                rows="4"
                placeholder="What needs to be done?"
                className={`${fieldClassName} resize-y`}
                aria-invalid={Boolean(errors.description)}
                {...register("description", {
                  required: "Add a short task description.",
                })}
              />
              {errors.description && errorMessage(errors.description.message)}

              {aiError && errorMessage(aiError)}

              {aiSummary && (
                <div className="mt-3 rounded-2xl border border-[#F5E7C6] bg-[#FAF3E1]/70 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#FA8112]">
                      ✦ AI Summary Preview
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setValue("description", aiSummary, {
                            shouldValidate: true,
                          });
                          setAiSummary("");
                        }}
                        className="rounded-lg bg-[#FA8112] px-3 py-1 text-xs font-bold text-white hover:opacity-90 transition"
                      >
                        Use Summary
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiSummary("")}
                        className="text-xs font-semibold text-gray-500 hover:text-[#222222]"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#222222] whitespace-pre-wrap">
                    {aiSummary}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="assignedTo" className="font-semibold">
                {isAdmin ? "Assign to Employee" : "Assigned To (Self)"}{" "}
                <span className="text-[#FA8112]">*</span>
              </label>
              {isAdmin && users.length > 0 ? (
                <select
                  id="assignedTo"
                  className={fieldClassName}
                  aria-invalid={Boolean(errors.assignedTo)}
                  {...register("assignedTo", {
                    required: "Select an employee.",
                  })}
                >
                  <option value="">-- Select Employee --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u.name || u.fullName || u.email}>
                      {u.name || u.fullName} ({u.email})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="assignedTo"
                  type="text"
                  readOnly={!isAdmin}
                  placeholder={isAdmin ? "Enter employee name or email" : ""}
                  className={`${fieldClassName} ${!isAdmin ? "bg-gray-100 cursor-not-allowed" : ""}`}
                  aria-invalid={Boolean(errors.assignedTo)}
                  {...register("assignedTo", {
                    required: "Enter the assigned employee or user.",
                  })}
                />
              )}
              {errors.assignedTo && errorMessage(errors.assignedTo.message)}
            </div>

            <div>
              <label htmlFor="priority" className="font-semibold">
                Priority
              </label>
              <select
                id="priority"
                className={fieldClassName}
                {...register("priority")}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label htmlFor="dueDate" className="font-semibold">
                Due date <span className="text-[#FA8112]">*</span>
              </label>
              <input
                id="dueDate"
                type="date"
                className={fieldClassName}
                aria-invalid={Boolean(errors.dueDate)}
                {...register("dueDate", { required: "Choose a due date." })}
              />
              {errors.dueDate && errorMessage(errors.dueDate.message)}
            </div>

            <div>
              <label htmlFor="status" className="font-semibold">
                Status
              </label>
              <select
                id="status"
                className={fieldClassName}
                {...register("status")}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="task-file" className="font-semibold">
                Attach file <span className="text-xs font-normal text-gray-500">(optional, max 2 MB)</span>
              </label>
              <input
                id="task-file"
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > MAX_FILE_SIZE) {
                    setFileError("File size must not exceed 2 MB.");
                    setAttachedFile(null);
                  } else {
                    setFileError(null);
                    setAttachedFile(file);
                  }
                }}
                className="mt-2 block w-full rounded-xl border border-[#222222]/15 bg-[#FAF3E1]/40 px-4 py-2.5 text-sm text-gray-600 file:mr-4 file:rounded-xl file:border-0 file:bg-[#FA8112] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:opacity-90"
              />
              {attachedFile && (
                <p className="mt-1.5 text-xs text-gray-600">
                  Selected: <span className="font-semibold">{attachedFile.name}</span>
                </p>
              )}
              {fileError && errorMessage(fileError)}
            </div>
          </div>

          <div className="mt-8 flex justify-end border-t border-[#222222]/10 pt-6">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-gradient-to-r from-[#FA8112] to-[#F5B34C] px-8 py-3.5 font-bold text-[#222222] shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 sm:w-auto"
            >
              {submitting ? "Saving task..." : "Create task"}
            </button>
          </div>
        </form>

        <div className="mt-10">
          <FileUpload key={filesReloadKey} />
        </div>
      </div>
    </main>
  );
}

export default NewTask;
