import {
  FILTERS,
  addTask,
  countRemaining,
  deleteTask,
  filterTasks,
  loadTasks,
  saveTasks,
  toggleTask
} from "./task-store.mjs";

const EMPTY_MESSAGES = Object.freeze({
  [FILTERS.ALL]: "No focus tasks yet. Add your first task above.",
  [FILTERS.ACTIVE]: "No active tasks remaining.",
  [FILTERS.COMPLETED]: "No completed tasks yet."
});

const formEl = document.querySelector('[data-testid="task-form"]');
const inputEl = document.querySelector('[data-testid="task-input"]');
const errorEl = document.querySelector('[data-testid="task-error"]');
const listEl = document.querySelector('[data-testid="task-list"]');
const emptyEl = document.querySelector('[data-testid="task-empty"]');
const countEl = document.querySelector('[data-testid="task-count"]');
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

const state = {
  tasks: loadTasks(window.localStorage),
  filter: FILTERS.ALL,
  error: ""
};

function formatRemainingCount(count) {
  return count === 1 ? "1 task remaining" : `${count} tasks remaining`;
}

function buildTaskElement(task) {
  const item = document.createElement("li");
  item.className = task.completed ? "task-item task-item--completed" : "task-item";
  item.dataset.testid = "task-item";
  item.dataset.taskId = task.id;
  item.dataset.completed = String(task.completed);

  const label = document.createElement("label");
  label.className = "task-main";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-toggle";
  checkbox.checked = task.completed;
  checkbox.dataset.testid = "task-toggle";
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as ${task.completed ? "active" : "completed"}`);
  checkbox.addEventListener("change", () => {
    state.tasks = toggleTask(state.tasks, task.id);
    saveTasks(window.localStorage, state.tasks);
    render();
  });

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  label.append(checkbox, title);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "task-delete";
  removeButton.dataset.testid = "task-delete";
  removeButton.textContent = "Delete";
  removeButton.setAttribute("aria-label", `Delete "${task.title}"`);
  removeButton.addEventListener("click", () => {
    state.tasks = deleteTask(state.tasks, task.id);
    saveTasks(window.localStorage, state.tasks);
    render();
  });

  item.append(label, removeButton);
  return item;
}

function render() {
  const remaining = countRemaining(state.tasks);
  countEl.textContent = formatRemainingCount(remaining);
  countEl.dataset.remainingCount = String(remaining);

  if (state.error) {
    errorEl.textContent = state.error;
    errorEl.hidden = false;
  } else {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  for (const button of filterButtons) {
    const isActive = button.dataset.filter === state.filter;
    button.setAttribute("aria-pressed", String(isActive));
  }

  const visibleTasks = filterTasks(state.tasks, state.filter);
  listEl.replaceChildren(...visibleTasks.map(buildTaskElement));

  if (visibleTasks.length === 0) {
    emptyEl.textContent = EMPTY_MESSAGES[state.filter] || EMPTY_MESSAGES[FILTERS.ALL];
    emptyEl.hidden = false;
  } else {
    emptyEl.hidden = true;
  }
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = addTask(state.tasks, inputEl.value);
  if (!result.ok) {
    state.error = result.error;
    render();
    inputEl.focus();
    return;
  }
  state.tasks = result.tasks;
  state.error = "";
  saveTasks(window.localStorage, state.tasks);
  inputEl.value = "";
  render();
  inputEl.focus();
});

inputEl.addEventListener("input", () => {
  if (state.error && inputEl.value.trim().length > 0) {
    state.error = "";
    render();
  }
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter || FILTERS.ALL;
    render();
  });
}

render();
