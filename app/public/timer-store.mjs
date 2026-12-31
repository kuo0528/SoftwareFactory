export const TIMER_STORAGE_KEY = "focusboard.timer.v1";

export const TIMER_MODES = Object.freeze({
  FOCUS: "focus",
  BREAK: "break"
});

export const TIMER_STATUS = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  PAUSED: "paused"
});

export const DEFAULT_FOCUS_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;
export const DEFAULT_FOCUS_SECONDS = DEFAULT_FOCUS_MINUTES * 60;
export const DEFAULT_BREAK_SECONDS = DEFAULT_BREAK_MINUTES * 60;

export const TEST_FOCUS_SECONDS = 3;
export const TEST_BREAK_SECONDS = 2;

export const MIN_FOCUS_MINUTES = 1;
export const MAX_FOCUS_MINUTES = 120;
export const MIN_BREAK_MINUTES = 1;
export const MAX_BREAK_MINUTES = 60;

const MIN_DURATION_SECONDS = 1;
const MAX_FOCUS_SECONDS = MAX_FOCUS_MINUTES * 60;
const MAX_BREAK_SECONDS = MAX_BREAK_MINUTES * 60;

function isIntegerInRange(value, min, max) {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function parseStrictPositiveInt(rawValue, min, max) {
  if (rawValue === null || rawValue === undefined) {
    return null;
  }
  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return null;
  }
  return parsed;
}

function hasValidTaskId(taskId, validTaskIds) {
  if (typeof taskId !== "string" || taskId.trim().length === 0) {
    return false;
  }
  if (!validTaskIds) {
    return true;
  }
  if (validTaskIds instanceof Set) {
    return validTaskIds.has(taskId);
  }
  if (Array.isArray(validTaskIds)) {
    return validTaskIds.includes(taskId);
  }
  return false;
}

export function getDurationForMode(state, mode = state.mode) {
  return mode === TIMER_MODES.BREAK ? state.breakDurationSeconds : state.focusDurationSeconds;
}

export function createDefaultTimerState() {
  return {
    mode: TIMER_MODES.FOCUS,
    status: TIMER_STATUS.IDLE,
    focusDurationSeconds: DEFAULT_FOCUS_SECONDS,
    breakDurationSeconds: DEFAULT_BREAK_SECONDS,
    remainingSeconds: DEFAULT_FOCUS_SECONDS,
    activeTaskId: null
  };
}

export function formatTimerDisplay(totalSeconds) {
  const safeSeconds =
    typeof totalSeconds === "number" && Number.isFinite(totalSeconds)
      ? Math.max(0, Math.floor(totalSeconds))
      : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function validateTimerMinutes(rawFocusMinutes, rawBreakMinutes) {
  const focusMinutes = parseStrictPositiveInt(
    rawFocusMinutes,
    MIN_FOCUS_MINUTES,
    MAX_FOCUS_MINUTES
  );
  if (focusMinutes === null) {
    return {
      ok: false,
      error: `Focus minutes must be a whole number between ${MIN_FOCUS_MINUTES} and ${MAX_FOCUS_MINUTES}.`,
      focusDurationSeconds: null,
      breakDurationSeconds: null
    };
  }

  const breakMinutes = parseStrictPositiveInt(
    rawBreakMinutes,
    MIN_BREAK_MINUTES,
    MAX_BREAK_MINUTES
  );
  if (breakMinutes === null) {
    return {
      ok: false,
      error: `Break minutes must be a whole number between ${MIN_BREAK_MINUTES} and ${MAX_BREAK_MINUTES}.`,
      focusDurationSeconds: null,
      breakDurationSeconds: null
    };
  }

  return {
    ok: true,
    error: "",
    focusDurationSeconds: focusMinutes * 60,
    breakDurationSeconds: breakMinutes * 60
  };
}

export function parseQueryDurationOverrides(search) {
  if (typeof search !== "string" || search.trim().length === 0) {
    return { focusSeconds: null, breakSeconds: null };
  }
  const params = new URLSearchParams(search);
  return {
    focusSeconds: parseStrictPositiveInt(
      params.get("focusSeconds"),
      MIN_DURATION_SECONDS,
      MAX_FOCUS_SECONDS
    ),
    breakSeconds: parseStrictPositiveInt(
      params.get("breakSeconds"),
      MIN_DURATION_SECONDS,
      MAX_BREAK_SECONDS
    )
  };
}

export function applyQueryOverrides(state, search) {
  const overrides = parseQueryDurationOverrides(search);
  if (overrides.focusSeconds === null && overrides.breakSeconds === null) {
    return state;
  }

  const nextFocus = overrides.focusSeconds ?? state.focusDurationSeconds;
  const nextBreak = overrides.breakSeconds ?? state.breakDurationSeconds;
  if (nextFocus === state.focusDurationSeconds && nextBreak === state.breakDurationSeconds) {
    return state;
  }

  const nextState = {
    ...state,
    focusDurationSeconds: nextFocus,
    breakDurationSeconds: nextBreak,
    status: TIMER_STATUS.IDLE
  };
  return {
    ...nextState,
    remainingSeconds: getDurationForMode(nextState)
  };
}

export function normalizeTimerState(raw, validTaskIds = null) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return createDefaultTimerState();
  }

  const mode = raw.mode === TIMER_MODES.BREAK ? TIMER_MODES.BREAK : TIMER_MODES.FOCUS;
  const focusDurationSeconds = isIntegerInRange(
    raw.focusDurationSeconds,
    MIN_DURATION_SECONDS,
    MAX_FOCUS_SECONDS
  )
    ? raw.focusDurationSeconds
    : DEFAULT_FOCUS_SECONDS;
  const breakDurationSeconds = isIntegerInRange(
    raw.breakDurationSeconds,
    MIN_DURATION_SECONDS,
    MAX_BREAK_SECONDS
  )
    ? raw.breakDurationSeconds
    : DEFAULT_BREAK_SECONDS;

  const modeDuration = mode === TIMER_MODES.BREAK ? breakDurationSeconds : focusDurationSeconds;
  const hasValidRemaining = isIntegerInRange(raw.remainingSeconds, 1, modeDuration);
  const remainingSeconds = hasValidRemaining ? raw.remainingSeconds : modeDuration;

  let status = TIMER_STATUS.IDLE;
  if (
    hasValidRemaining &&
    (raw.status === TIMER_STATUS.RUNNING || raw.status === TIMER_STATUS.PAUSED)
  ) {
    status = TIMER_STATUS.PAUSED;
  }

  const activeTaskId = hasValidTaskId(raw.activeTaskId, validTaskIds) ? raw.activeTaskId : null;

  return {
    mode,
    status,
    focusDurationSeconds,
    breakDurationSeconds,
    remainingSeconds,
    activeTaskId
  };
}

export function loadTimerState(storage, validTaskIds = null) {
  if (!storage || typeof storage.getItem !== "function") {
    return createDefaultTimerState();
  }
  try {
    const raw = storage.getItem(TIMER_STORAGE_KEY);
    if (!raw) {
      return createDefaultTimerState();
    }
    const parsed = JSON.parse(raw);
    return normalizeTimerState(parsed, validTaskIds);
  } catch {
    return createDefaultTimerState();
  }
}

export function saveTimerState(storage, state) {
  if (!storage || typeof storage.setItem !== "function") {
    return false;
  }
  try {
    const payload = {
      mode: state.mode,
      status: state.status,
      focusDurationSeconds: state.focusDurationSeconds,
      breakDurationSeconds: state.breakDurationSeconds,
      remainingSeconds: state.remainingSeconds,
      activeTaskId: state.activeTaskId
    };
    storage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function startTimer(state) {
  if (state.status === TIMER_STATUS.RUNNING) {
    return state;
  }
  const remainingSeconds =
    state.remainingSeconds > 0 ? state.remainingSeconds : getDurationForMode(state);
  return {
    ...state,
    status: TIMER_STATUS.RUNNING,
    remainingSeconds
  };
}

export function pauseTimer(state) {
  if (state.status !== TIMER_STATUS.RUNNING) {
    return state;
  }
  return {
    ...state,
    status: TIMER_STATUS.PAUSED
  };
}

export function resetTimer(state) {
  return {
    ...state,
    status: TIMER_STATUS.IDLE,
    remainingSeconds: getDurationForMode(state)
  };
}

export function switchTimerMode(state, nextMode) {
  if (nextMode !== TIMER_MODES.FOCUS && nextMode !== TIMER_MODES.BREAK) {
    return state;
  }
  return {
    ...state,
    mode: nextMode,
    status: TIMER_STATUS.IDLE,
    remainingSeconds: getDurationForMode(state, nextMode)
  };
}

export function tickTimer(state) {
  if (state.status !== TIMER_STATUS.RUNNING) {
    return {
      state,
      completedMode: null,
      completedTaskId: null
    };
  }
  if (state.remainingSeconds > 1) {
    return {
      state: {
        ...state,
        remainingSeconds: state.remainingSeconds - 1
      },
      completedMode: null,
      completedTaskId: null
    };
  }

  const completedMode = state.mode;
  const completedTaskId = completedMode === TIMER_MODES.FOCUS ? state.activeTaskId : null;
  const nextMode = completedMode === TIMER_MODES.FOCUS ? TIMER_MODES.BREAK : TIMER_MODES.FOCUS;
  const nextRemaining = getDurationForMode(state, nextMode);

  return {
    state: {
      ...state,
      mode: nextMode,
      status: TIMER_STATUS.IDLE,
      remainingSeconds: nextRemaining
    },
    completedMode,
    completedTaskId
  };
}

export function setTimerDurations(state, focusDurationSeconds, breakDurationSeconds) {
  if (state.status === TIMER_STATUS.RUNNING) {
    return {
      ok: false,
      error: "Pause or reset the timer before changing durations.",
      state
    };
  }
  if (
    !isIntegerInRange(focusDurationSeconds, MIN_DURATION_SECONDS, MAX_FOCUS_SECONDS) ||
    !isIntegerInRange(breakDurationSeconds, MIN_DURATION_SECONDS, MAX_BREAK_SECONDS)
  ) {
    return {
      ok: false,
      error: "Invalid timer durations.",
      state
    };
  }
  const updated = {
    ...state,
    focusDurationSeconds,
    breakDurationSeconds,
    status: TIMER_STATUS.IDLE
  };
  return {
    ok: true,
    error: "",
    state: {
      ...updated,
      remainingSeconds: getDurationForMode(updated)
    }
  };
}

export function applyTimerPreset(state, preset) {
  if (preset === "standard") {
    return setTimerDurations(state, DEFAULT_FOCUS_SECONDS, DEFAULT_BREAK_SECONDS);
  }
  if (preset === "test") {
    return setTimerDurations(state, TEST_FOCUS_SECONDS, TEST_BREAK_SECONDS);
  }
  return {
    ok: false,
    error: "Unknown timer preset.",
    state
  };
}

export function selectActiveTask(state, taskId) {
  if (typeof taskId !== "string" || taskId.trim().length === 0) {
    return {
      ...state,
      activeTaskId: null
    };
  }
  const nextTaskId = state.activeTaskId === taskId ? null : taskId;
  return {
    ...state,
    activeTaskId: nextTaskId
  };
}

export function reconcileDeletedTask(state, deletedTaskId) {
  if (state.activeTaskId !== deletedTaskId) {
    return state;
  }
  return {
    ...state,
    activeTaskId: null,
    status: TIMER_STATUS.IDLE,
    remainingSeconds: getDurationForMode(state)
  };
}
