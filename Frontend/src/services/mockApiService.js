import apiClient from "./api.js";

const PRIORITIES = ["High", "Medium", "Low"];

const ACTIVITY_STYLES = [
  {
    action: "completed the task",
    icon: "✓",
    color: "bg-green-100 text-green-600",
  },
  {
    action: "created a new task",
    icon: "+",
    color: "bg-orange-100 text-orange-600",
  },
  {
    action: "updated the workflow for",
    icon: "↻",
    color: "bg-blue-100 text-blue-600",
  },
  {
    action: "assigned a team review on",
    icon: "♧",
    color: "bg-purple-100 text-purple-600",
  },
];

const capitalize = (text = "") => {
  const trimmed = text.trim();
  if (!trimmed) return "Untitled Task";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

const formatDueDate = (offsetDays = 0) => {
  const baseDate = new Date("2026-11-30T00:00:00");
  baseDate.setDate(baseDate.getDate() + (offsetDays % 14));
  return baseDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const deriveStatus = (todo) => {
  if (todo.completed) return "Completed";
  return todo.id % 2 === 0 ? "In Progress" : "Pending";
};

/**
 * Fetches tasks, users, and recent activity feed from JSONPlaceholder Mock API.
 */
export async function fetchWorkspaceData({ limit = 12, signal } = {}) {
  const [todosRes, usersRes, postsRes] = await Promise.all([
    apiClient.get("/todos", { params: { _limit: limit }, signal }),
    apiClient.get("/users", { signal }),
    apiClient.get("/posts", { params: { _limit: 5 }, signal }),
  ]);

  const users = usersRes.data;
  const userById = new Map(users.map((user) => [user.id, user]));

  const tasks = todosRes.data.map((todo) => {
    const assignee = userById.get(todo.userId);
    return {
      id: todo.id,
      name: capitalize(todo.title),
      employee: assignee ? assignee.name : `Member #${todo.userId}`,
      employeeEmail: assignee?.email || "",
      priority: PRIORITIES[todo.id % PRIORITIES.length],
      dueDate: formatDueDate(todo.id),
      status: deriveStatus(todo),
      completed: Boolean(todo.completed),
    };
  });

  const activities = postsRes.data.map((post, index) => {
    const actor = userById.get(post.userId) || users[index % users.length];
    const style = ACTIVITY_STYLES[index % ACTIVITY_STYLES.length];
    const shortTitle = capitalize(post.title.split(" ").slice(0, 4).join(" "));

    return {
      id: post.id,
      user: actor ? actor.name : `Member #${post.userId}`,
      action: style.action,
      task: shortTitle,
      time: `${(index + 1) * 12} minutes ago`,
      icon: style.icon,
      color: style.color,
    };
  });

  return {
    tasks,
    users,
    activities,
    fetchedAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

/**
 * Creates a new task against the Mock API POST /todos endpoint.
 */
export async function createMockTask(taskInput) {
  const statusMap = {
    "To do": "Pending",
    "In progress": "In Progress",
    Pending: "Pending",
    "In Progress": "In Progress",
    Completed: "Completed",
  };

  const normalizedStatus = statusMap[taskInput.status] || "Pending";
  const isCompleted = normalizedStatus === "Completed";

  const response = await apiClient.post("/todos", {
    title: taskInput.title,
    completed: isCompleted,
    userId: 1,
    description: taskInput.description,
    assignee: taskInput.assignee,
    priority: taskInput.priority,
    dueDate: taskInput.dueDate,
  });

  const formattedDueDate = taskInput.dueDate
    ? new Date(`${taskInput.dueDate}T00:00:00`).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : formatDueDate(1);

  return {
    id: Date.now(),
    apiId: response.data.id || 201,
    isLocal: true,
    name: capitalize(taskInput.title),
    employee: taskInput.assignee,
    priority: taskInput.priority === "Urgent" ? "High" : taskInput.priority || "Medium",
    dueDate: formattedDueDate,
    status: normalizedStatus,
    completed: isCompleted,
    description: taskInput.description,
  };
}

/**
 * Updates a task status against the Mock API PATCH /todos/:id endpoint.
 */
export async function updateMockTaskStatus(taskId, nextStatus) {
  const completed = nextStatus === "Completed";
  await apiClient.patch(`/todos/${taskId}`, { completed });
  return { id: taskId, status: nextStatus, completed };
}
