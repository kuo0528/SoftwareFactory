import {
  FILTERS,
  addTask,
  countRemaining,
  deleteTask,
  filterTasks,
  incrementTaskPomodoro,
  loadTasks,
  saveTasks,
  toggleTask
} from "./task-store.mjs";
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_BREAK_SECONDS,
  DEFAULT_FOCUS_MINUTES,
  DEFAULT_FOCUS_SECONDS,
  TEST_BREAK_SECONDS,
  TEST_FOCUS_SECONDS,
  TIMER_MODES,
  TIMER_STATUS,
  applyQueryOverrides,
  applyTimerPreset,
  formatTimerDisplay,
  loadTimerState,
  pauseTimer,
  reconcileDeletedTask,
  resetTimer,
  saveTimerState,
  selectActiveTask,
  setTimerDurations,
  startTimer,
  switchTimerMode,
  tickTimer,
  validateTimerMinutes
} from "./timer-store.mjs";

const EMPTY_MESSAGES = Object.freeze({
  [FILTERS.ALL]: "No focus tasks yet. Add your first task above.",
  [FILTERS.ACTIVE]: "No active tasks remaining.",
  [FILTERS.COMPLETED]: "No completed tasks yet."
});

const STATUS_LABELS = Object.freeze({
  [TIMER_STATUS.IDLE]: "Idle",
  [TIMER_STATUS.RUNNING]: "Running",
  [TIMER_STATUS.PAUSED]: "Paused"
});

const formEl = document.querySelector('[data-testid="task-form"]');
const inputEl = document.querySelector('[data-testid="task-input"]');
const errorEl = document.querySelector('[data-testid="task-error"]');
const listEl = document.querySelector('[data-testid="task-list"]');
const emptyEl = document.querySelector('[data-testid="task-empty"]');
const countEl = document.querySelector('[data-testid="task-count"]');
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

const timerPanelEl = document.querySelector('[data-testid="timer-panel"]');
const timerModeEl = document.querySelector('[data-testid="timer-mode"]');
const timerStatusEl = document.querySelector('[data-testid="timer-status"]');
const timerDisplayEl = document.querySelector('[data-testid="timer-display"]');
const timerActiveTaskEl = document.querySelector('[data-testid="timer-active-task"]');
const timerAnnouncementEl = document.querySelector('[data-testid="timer-announcement"]');
const timerErrorEl = document.querySelector('[data-testid="timer-error"]');
const timerStartBtn = document.querySelector('[data-testid="timer-start"]');
const timerPauseBtn = document.querySelector('[data-testid="timer-pause"]');
const timerResetBtn = document.querySelector('[data-testid="timer-reset"]');
const timerModeFocusBtn = document.querySelector('[data-testid="timer-mode-focus"]');
const timerModeBreakBtn = document.querySelector('[data-testid="timer-mode-break"]');
const presetStandardBtn = document.querySelector('[data-testid="timer-preset-standard"]');
const presetTestBtn = document.querySelector('[data-testid="timer-preset-test"]');
const timerSettingsForm = document.querySelector('[data-testid="timer-settings-form"]');
const focusMinutesInput = document.querySelector('[data-testid="timer-focus-minutes"]');
const breakMinutesInput = document.querySelector('[data-testid="timer-break-minutes"]');
const applySettingsBtn = document.querySelector('[data-testid="timer-apply-settings"]');

const initialTasks = loadTasks(window.localStorage);
const initialValidIds = new Set(initialTasks.map((task) => task.id));
const loadedTimer = loadTimerState(window.localStorage, initialValidIds);
const initialTimer = applyQueryOverrides(loadedTimer, window.location.search);

if (initialTimer !== loadedTimer) {
  saveTimerState(window.localStorage, initialTimer);
}

const state = {
  tasks: initialTasks,
  filter: FILTERS.ALL,
  error: "",
  timer: initialTimer,
  timerError: "",
  timerAnnouncement: ""
};

let tickIntervalId = null;

function formatRemainingCount(count) {
  return count === 1 ? "1 task remaining" : `${count} tasks remaining`;
}

function formatPomodoroBadge(count) {
  return count === 1 ? "1 pomodoro" : `${count} pomodoros`;
}

function findTaskById(tasks, taskId) {
  if (!taskId) {
    return null;
  }
  return tasks.find((task) => task.id === taskId) || null;
}

function syncDurationInputs(timer) {
  if (timer.focusDurationSeconds % 60 === 0) {
    focusMinutesInput.value = String(timer.focusDurationSeconds / 60);
  }
  if (timer.breakDurationSeconds % 60 === 0) {
    breakMinutesInput.value = String(timer.breakDurationSeconds / 60);
  }
}

function stopTickInterval() {
  if (tickIntervalId !== null) {
    window.clearInterval(tickIntervalId);
    tickIntervalId = null;
  }
}

function handleTimerTick() {
  const result = tickTimer(state.timer);
  state.timer = result.state;

  if (result.completedMode !== null) {
    stopTickInterval();
    let tasksChanged = false;
    if (result.completedMode === TIMER_MODES.FOCUS) {
      const completedTask = findTaskById(state.tasks, result.completedTaskId);
      if (completedTask) {
        state.tasks = incrementTaskPomodoro(state.tasks, completedTask.id);
        saveTasks(window.localStorage, state.tasks);
        tasksChanged = true;
        state.timerAnnouncement = `Focus complete! Logged a pomodoro for "${completedTask.title}". Ready for break.`;
      } else {
        state.timerAnnouncement = "Focus complete! Ready for a short break.";
      }
    } else {
      state.timerAnnouncement = "Break complete! Ready for your next focus block.";
    }
    saveTimerState(window.localStorage, state.timer);
    renderTimer();
    if (tasksChanged) {
      renderTasks();
    }
    return;
  }

  saveTimerState(window.localStorage, state.timer);
  renderTimer();
}

function startTickInterval() {
  if (tickIntervalId !== null) {
    return;
  }
  tickIntervalId = window.setInterval(handleTimerTick, 1000);
}

function renderTimer() {
  const timer = state.timer;
  const isRunning = timer.status === TIMER_STATUS.RUNNING;
  const activeTask = findTaskById(state.tasks, timer.activeTaskId);

  timerPanelEl.dataset.mode = timer.mode;
  timerPanelEl.dataset.status = timer.status;

  timerModeEl.dataset.mode = timer.mode;
  timerModeEl.textContent = timer.mode === TIMER_MODES.BREAK ? "Break" : "Focus";

  timerStatusEl.dataset.status = timer.status;
  timerStatusEl.textContent = STATUS_LABELS[timer.status] || STATUS_LABELS[TIMER_STATUS.IDLE];

  timerDisplayEl.textContent = formatTimerDisplay(timer.remainingSeconds);
  timerDisplayEl.dataset.remainingSeconds = String(timer.remainingSeconds);

  if (activeTask) {
    timerActiveTaskEl.textContent = `Focusing on: ${activeTask.title}`;
    timerActiveTaskEl.dataset.activeTaskId = activeTask.id;
  } else {
    timerActiveTaskEl.textContent = "No task selected (Free focus)";
    timerActiveTaskEl.dataset.activeTaskId = "";
  }

  timerStartBtn.disabled = isRunning;
  timerStartBtn.textContent = timer.status === TIMER_STATUS.PAUSED ? "Resume" : "Start";
  timerPauseBtn.disabled = !isRunning;

  timerModeFocusBtn.setAttribute("aria-pressed", String(timer.mode === TIMER_MODES.FOCUS));
  timerModeBreakBtn.setAttribute("aria-pressed", String(timer.mode === TIMER_MODES.BREAK));

  const isStandardPreset =
    timer.focusDurationSeconds === DEFAULT_FOCUS_SECONDS &&
    timer.breakDurationSeconds === DEFAULT_BREAK_SECONDS;
  const isTestPreset =
    timer.focusDurationSeconds === TEST_FOCUS_SECONDS &&
    timer.breakDurationSeconds === TEST_BREAK_SECONDS;

  presetStandardBtn.setAttribute("aria-pressed", String(isStandardPreset));
  presetTestBtn.setAttribute("aria-pressed", String(isTestPreset));
  presetStandardBtn.disabled = isRunning;
  presetTestBtn.disabled = isRunning;
  focusMinutesInput.disabled = isRunning;
  breakMinutesInput.disabled = isRunning;
  applySettingsBtn.disabled = isRunning;

  timerAnnouncementEl.textContent = state.timerAnnouncement;

  if (state.timerError) {
    timerErrorEl.textContent = state.timerError;
    timerErrorEl.hidden = false;
  } else {
    timerErrorEl.textContent = "";
    timerErrorEl.hidden = true;
  }
}

function buildTaskElement(task) {
  const isFocused = state.timer.activeTaskId === task.id;
  const item = document.createElement("li");
  const classes = ["task-item"];
  if (task.completed) {
    classes.push("task-item--completed");
  }
  if (isFocused) {
    classes.push("task-item--focused");
  }
  item.className = classes.join(" ");
  item.dataset.testid = "task-item";
  item.dataset.taskId = task.id;
  item.dataset.completed = String(task.completed);
  item.dataset.focused = String(isFocused);

  const label = document.createElement("label");
  label.className = "task-main";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-toggle";
  checkbox.checked = task.completed;
  checkbox.dataset.testid = "task-toggle";
  checkbox.setAttribute(
    "aria-label",
    `Mark "${task.title}" as ${task.completed ? "active" : "completed"}`
  );
  checkbox.addEventListener("change", () => {
    state.tasks = toggleTask(state.tasks, task.id);
    saveTasks(window.localStorage, state.tasks);
    renderTasks();
  });

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  label.append(checkbox, title);

  const controls = document.createElement("div");
  controls.className = "task-controls";

  const pomodoros = document.createElement("span");
  pomodoros.className = "task-pomodoros";
  pomodoros.dataset.testid = "task-pomodoros";
  pomodoros.dataset.pomodoroCount = String(task.pomodoroCount);
  pomodoros.textContent = formatPomodoroBadge(task.pomodoroCount);

  const focusButton = document.createElement("button");
  focusButton.type = "button";
  focusButton.className = "task-focus";
  focusButton.dataset.testid = "task-focus";
  focusButton.setAttribute("aria-pressed", String(isFocused));
  focusButton.textContent = isFocused ? "Focusing" : "Focus";
  focusButton.setAttribute(
    "aria-label",
    isFocused ? `Stop focusing on "${task.title}"` : `Focus on "${task.title}"`
  );
  focusButton.addEventListener("click", () => {
    state.timer = selectActiveTask(state.timer, task.id);
    saveTimerState(window.localStorage, state.timer);
    renderTimer();
    renderTasks();
  });

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "task-delete";
  removeButton.dataset.testid = "task-delete";
  removeButton.textContent = "Delete";
  removeButton.setAttribute("aria-label", `Delete "${task.title}"`);
  removeButton.addEventListener("click", () => {
    const wasActive = state.timer.activeTaskId === task.id;
    state.tasks = deleteTask(state.tasks, task.id);
    saveTasks(window.localStorage, state.tasks);
    if (wasActive) {
      stopTickInterval();
      state.timer = reconcileDeletedTask(state.timer, task.id);
      state.timerAnnouncement = "Focused task deleted. Timer reset.";
      saveTimerState(window.localStorage, state.timer);
      renderTimer();
    }
    renderTasks();
  });

  controls.append(pomodoros, focusButton, removeButton);
  item.append(label, controls);
  return item;
}

function renderTasks() {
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

function applyCustomDurations() {
  if (state.timer.status === TIMER_STATUS.RUNNING) {
    state.timerError = "Pause or reset the timer before changing durations.";
    renderTimer();
    return;
  }
  const validation = validateTimerMinutes(focusMinutesInput.value, breakMinutesInput.value);
  if (!validation.ok) {
    state.timerError = validation.error;
    renderTimer();
    return;
  }
  const updated = setTimerDurations(
    state.timer,
    validation.focusDurationSeconds,
    validation.breakDurationSeconds
  );
  if (!updated.ok) {
    state.timerError = updated.error;
    renderTimer();
    return;
  }
  state.timer = updated.state;
  state.timerError = "";
  state.timerAnnouncement = "";
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
}

function handlePresetSelection(preset) {
  const result = applyTimerPreset(state.timer, preset);
  if (!result.ok) {
    state.timerError = result.error;
    renderTimer();
    return;
  }
  state.timer = result.state;
  state.timerError = "";
  state.timerAnnouncement = "";
  if (preset === "standard") {
    focusMinutesInput.value = String(DEFAULT_FOCUS_MINUTES);
    breakMinutesInput.value = String(DEFAULT_BREAK_MINUTES);
  }
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
}

timerStartBtn.addEventListener("click", () => {
  if (state.timer.status === TIMER_STATUS.RUNNING) {
    return;
  }
  state.timer = startTimer(state.timer);
  state.timerError = "";
  state.timerAnnouncement = "";
  saveTimerState(window.localStorage, state.timer);
  startTickInterval();
  renderTimer();
});

timerPauseBtn.addEventListener("click", () => {
  if (state.timer.status !== TIMER_STATUS.RUNNING) {
    return;
  }
  stopTickInterval();
  state.timer = pauseTimer(state.timer);
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
});

timerResetBtn.addEventListener("click", () => {
  stopTickInterval();
  state.timer = resetTimer(state.timer);
  state.timerError = "";
  state.timerAnnouncement = "";
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
});

timerModeFocusBtn.addEventListener("click", () => {
  stopTickInterval();
  state.timer = switchTimerMode(state.timer, TIMER_MODES.FOCUS);
  state.timerError = "";
  state.timerAnnouncement = "";
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
});

timerModeBreakBtn.addEventListener("click", () => {
  stopTickInterval();
  state.timer = switchTimerMode(state.timer, TIMER_MODES.BREAK);
  state.timerError = "";
  state.timerAnnouncement = "";
  saveTimerState(window.localStorage, state.timer);
  renderTimer();
});

presetStandardBtn.addEventListener("click", () => {
  handlePresetSelection("standard");
});

presetTestBtn.addEventListener("click", () => {
  handlePresetSelection("test");
});

timerSettingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  applyCustomDurations();
});

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = addTask(state.tasks, inputEl.value);
  if (!result.ok) {
    state.error = result.error;
    renderTasks();
    inputEl.focus();
    return;
  }
  state.tasks = result.tasks;
  state.error = "";
  saveTasks(window.localStorage, state.tasks);
  inputEl.value = "";
  renderTasks();
  inputEl.focus();
});

inputEl.addEventListener("input", () => {
  if (state.error && inputEl.value.trim().length > 0) {
    state.error = "";
    renderTasks();
  }
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter || FILTERS.ALL;
    renderTasks();
  });
}

syncDurationInputs(state.timer);
renderTimer();
renderTasks();
