import { useEffect, useState } from "react";
import {
  addTaskComment,
  createCalendarEvent,
  createProject,
  deleteCalendarEvent,
  deleteProject,
  getCalendarFeed,
  getProjects,
  getTaskComments,
} from "../../services/workspaceService";

function ProjectsCalendarPanel({ tasks = [], isAdmin = false, onUpdateTask }) {
  const [subTab, setSubTab] = useState("projects"); // "projects" | "calendar" | "comments"
  const [projects, setProjects] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");

  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projDeadline, setProjDeadline] = useState("");

  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventType, setEventType] = useState("event");

  const [subtaskText, setSubtaskText] = useState("");

  const loadProjects = async () => {
    try {
      const res = await getProjects();
      setProjects(res.projects || []);
    } catch {
      // ignore
    }
  };

  const loadCalendar = async () => {
    try {
      const res = await getCalendarFeed();
      setEvents(res.events || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadProjects();
    loadCalendar();
  }, []);

  useEffect(() => {
    if (tasks.length > 0 && !selectedTaskId) {
      setSelectedTaskId(tasks[0]._id);
    }
  }, [tasks, selectedTaskId]);

  useEffect(() => {
    if (!selectedTaskId) return;
    getTaskComments(selectedTaskId)
      .then((res) => setComments(res.comments || []))
      .catch(() => setComments([]));
  }, [selectedTaskId]);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projName.trim()) return;
    try {
      await createProject({
        name: projName.trim(),
        description: projDesc.trim(),
        deadline: projDeadline || null,
      });
      setProjName("");
      setProjDesc("");
      setProjDeadline("");
      loadProjects();
    } catch {
      // ignore
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Delete this project?")) return;
    try {
      await deleteProject(id);
      loadProjects();
    } catch {
      // ignore
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    try {
      await createCalendarEvent({
        title: eventTitle.trim(),
        startDate: eventDate,
        type: eventType,
      });
      setEventTitle("");
      setEventDate("");
      loadCalendar();
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedTaskId || !commentText.trim()) return;
    try {
      const res = await addTaskComment(selectedTaskId, commentText.trim());
      setComments((prev) => [...prev, res.comment]);
      setCommentText("");
    } catch {
      // ignore
    }
  };

  const selectedTask = tasks.find((t) => t._id === selectedTaskId) || null;

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!selectedTask || !subtaskText.trim()) return;
    const nextSubtasks = [
      ...(selectedTask.subtasks || []),
      { title: subtaskText.trim(), completed: false },
    ];
    await onUpdateTask?.(selectedTask._id, { subtasks: nextSubtasks });
    setSubtaskText("");
  };

  const handleToggleSubtask = async (idx) => {
    if (!selectedTask) return;
    const nextSubtasks = (selectedTask.subtasks || []).map((s, i) =>
      i === idx ? { ...s, completed: !s.completed } : s
    );
    const done = nextSubtasks.filter((s) => s.completed).length;
    const pct =
      nextSubtasks.length > 0 ? Math.round((done / nextSubtasks.length) * 100) : 0;
    await onUpdateTask?.(selectedTask._id, {
      subtasks: nextSubtasks,
      completionPercentage: pct,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5E7C6] pb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "projects", label: `Projects (${projects.length})` },
            { id: "calendar", label: `Calendar & Deadlines (${events.length})` },
            { id: "comments", label: "Subtasks & Comments" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                subTab === t.id
                  ? "bg-[#FA8112] text-white"
                  : "bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* PROJECTS TAB */}
      {subTab === "projects" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateProject} className="grid sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Project Name *"
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <input
              type="text"
              placeholder="Description"
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <input
              type="date"
              value={projDeadline}
              onChange={(e) => setProjDeadline(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#222222] text-white text-sm font-semibold py-2 px-4 hover:opacity-90"
            >
              + Create Project
            </button>
          </form>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.length === 0 ? (
              <p className="text-sm text-gray-500 col-span-full py-4">
                No projects yet. Create one above or use the AI Project Planner!
              </p>
            ) : (
              projects.map((p) => (
                <div
                  key={p._id}
                  className="p-4 rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-[#222222]">{p.name}</h4>
                    <span className="px-2 py-0.5 rounded-full bg-white text-xs font-semibold border border-[#F5E7C6]">
                      {p.status}
                    </span>
                  </div>
                  {p.description && (
                    <p className="text-xs text-gray-600 line-clamp-2">{p.description}</p>
                  )}
                  <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#FA8112] h-full"
                      style={{ width: `${p.progress || 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                    <span>
                      {p.progress || 0}% ({p.completedTaskCount || 0}/{p.taskCount || 0} tasks)
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(p._id)}
                        className="text-red-600 hover:underline font-semibold"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CALENDAR TAB */}
      {subTab === "calendar" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateEvent} className="grid sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Event or Reminder Title *"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="event">Event</option>
              <option value="reminder">Reminder</option>
              <option value="milestone">Milestone</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#FA8112] text-white text-sm font-semibold py-2 px-4 hover:opacity-90"
            >
              + Add to Calendar
            </button>
          </form>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {events.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No upcoming events or deadlines.</p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl border border-[#F5E7C6] flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <span className="font-semibold text-[#222222]">{ev.title}</span>
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-[#FAF3E1] text-xs font-semibold capitalize">
                      {ev.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-600">
                    <span>{new Date(ev.date).toLocaleDateString()}</span>
                    {ev.source === "event" && (
                      <button
                        type="button"
                        onClick={() => deleteCalendarEvent(ev.id).then(loadCalendar)}
                        className="text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUBTASKS & COMMENTS TAB */}
      {subTab === "comments" && (
        <div className="space-y-4">
          <select
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="w-full sm:w-96 rounded-xl border border-[#F5E7C6] px-4 py-2.5 text-sm"
          >
            {tasks.length === 0 && <option value="">No tasks available</option>}
            {tasks.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title} ({t.status})
              </option>
            ))}
          </select>

          {selectedTask && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Subtasks */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-[#222222]">
                  Subtasks ({selectedTask.completionPercentage || 0}% complete)
                </h4>
                <form onSubmit={handleAddSubtask} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add a subtask..."
                    value={subtaskText}
                    onChange={(e) => setSubtaskText(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#222222] text-white text-xs font-semibold"
                  >
                    Add
                  </button>
                </form>
                <div className="space-y-2">
                  {(selectedTask.subtasks || []).map((st, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF3E1]/50 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() => handleToggleSubtask(idx)}
                        className="accent-[#FA8112]"
                      />
                      <span className={st.completed ? "line-through text-gray-400" : ""}>
                        {st.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-[#222222]">
                  Team Comments (use @name to mention)
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-xs text-gray-500">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c._id} className="p-2.5 rounded-xl bg-[#FAF3E1]/50 text-xs">
                        <span className="font-bold text-[#222222]">{c.authorName}: </span>
                        <span className="text-gray-700">{c.content}</span>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#FA8112] text-white text-xs font-semibold"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProjectsCalendarPanel;
