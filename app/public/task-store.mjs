export const STORAGE_KEY = "focusboard.tasks.v1";

export const FILTERS = Object.freeze({
  ALL: "all",
  ACTIVE: "active",
  COMPLETED: "completed"
});

function createTaskId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizePomodoroCount(value) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }
  return 0;
}

function normalizeTask(item) {
  if (!item || typeof item !== "object") {
    return null;
  }
  if (typeof item.id !== "string" || item.id.trim().length === 0) {
    return null;
  }
  if (typeof item.title !== "string" || item.title.trim().length === 0) {
    return null;
  }
  if (typeof item.completed !== "boolean") {
    return null;
  }
  return {
    id: item.id,
    title: item.title.trim(),
    completed: item.completed,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : "",
    pomodoroCount: normalizePomodoroCount(item.pomodoroCount)
  };
}

export function loadTasks(storage) {
  if (!storage || typeof storage.getItem !== "function") {
    return [];
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalizeTask).filter((item) => item !== null);
  } catch {
    return [];
  }
}

export function saveTasks(storage, tasks) {
  if (!storage || typeof storage.setItem !== "function") {
    return false;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}

export function validateTaskTitle(rawTitle) {
  const title = String(rawTitle ?? "").trim();
  if (title.length === 0) {
    return {
      ok: false,
      error: "Please enter a task title.",
      title: ""
    };
  }
  return {
    ok: true,
    error: "",
    title
  };
}

export function addTask(tasks, rawTitle, options = {}) {
  const validation = validateTaskTitle(rawTitle);
  if (!validation.ok) {
    return {
      ok: false,
      error: validation.error,
      tasks,
      task: null
    };
  }
  const task = {
    id: options.id || createTaskId(),
    title: validation.title,
    completed: false,
    createdAt: options.createdAt || new Date().toISOString(),
    pomodoroCount: normalizePomodoroCount(options.pomodoroCount)
  };
  return {
    ok: true,
    error: "",
    tasks: [...tasks, task],
    task
  };
}

export function toggleTask(tasks, id) {
  return tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }
    return {
      ...task,
      completed: !task.completed
    };
  });
}

export function incrementTaskPomodoro(tasks, id) {
  let matched = false;
  const updated = tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }
    matched = true;
    return {
      ...task,
      pomodoroCount: normalizePomodoroCount(task.pomodoroCount) + 1
    };
  });
  return matched ? updated : tasks;
}

export function deleteTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks, filter) {
  if (filter === FILTERS.ACTIVE) {
    return tasks.filter((task) => !task.completed);
  }
  if (filter === FILTERS.COMPLETED) {
    return tasks.filter((task) => task.completed);
  }
  return [...tasks];
}

export function countRemaining(tasks) {
  return tasks.filter((task) => !task.completed).length;
}
