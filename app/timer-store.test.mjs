import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_BREAK_SECONDS,
  DEFAULT_FOCUS_SECONDS,
  TEST_BREAK_SECONDS,
  TEST_FOCUS_SECONDS,
  TIMER_MODES,
  TIMER_STATUS,
  TIMER_STORAGE_KEY,
  applyQueryOverrides,
  applyTimerPreset,
  createDefaultTimerState,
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
} from "./public/timer-store.mjs";

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    }
  };
}

test("createDefaultTimerState and formatTimerDisplay return standard 25:00 / 05:00 defaults", () => {
  const state = createDefaultTimerState();
  assert.deepEqual(state, {
    mode: TIMER_MODES.FOCUS,
    status: TIMER_STATUS.IDLE,
    focusDurationSeconds: DEFAULT_FOCUS_SECONDS,
    breakDurationSeconds: DEFAULT_BREAK_SECONDS,
    remainingSeconds: DEFAULT_FOCUS_SECONDS,
    activeTaskId: null
  });
  assert.equal(formatTimerDisplay(1500), "25:00");
  assert.equal(formatTimerDisplay(300), "05:00");
  assert.equal(formatTimerDisplay(3), "00:03");
  assert.equal(formatTimerDisplay(0), "00:00");
  assert.equal(formatTimerDisplay(-10), "00:00");
  assert.equal(formatTimerDisplay(Number.NaN), "00:00");
});

test("start, pause, resume, reset, and mode switch follow timer state machine rules", () => {
  const initial = selectActiveTask(createDefaultTimerState(), "task-1");
  const running = startTimer(initial);
  assert.equal(running.status, TIMER_STATUS.RUNNING);
  assert.equal(running.remainingSeconds, DEFAULT_FOCUS_SECONDS);

  assert.equal(startTimer(running), running);

  const afterTick = tickTimer(running).state;
  assert.equal(afterTick.remainingSeconds, DEFAULT_FOCUS_SECONDS - 1);

  const paused = pauseTimer(afterTick);
  assert.equal(paused.status, TIMER_STATUS.PAUSED);
  assert.equal(paused.remainingSeconds, DEFAULT_FOCUS_SECONDS - 1);
  assert.equal(pauseTimer(paused), paused);

  const resumed = startTimer(paused);
  assert.equal(resumed.status, TIMER_STATUS.RUNNING);
  assert.equal(resumed.remainingSeconds, DEFAULT_FOCUS_SECONDS - 1);

  const reset = resetTimer(resumed);
  assert.equal(reset.status, TIMER_STATUS.IDLE);
  assert.equal(reset.mode, TIMER_MODES.FOCUS);
  assert.equal(reset.remainingSeconds, DEFAULT_FOCUS_SECONDS);
  assert.equal(reset.activeTaskId, "task-1");

  const switched = switchTimerMode(resumed, TIMER_MODES.BREAK);
  assert.equal(switched.mode, TIMER_MODES.BREAK);
  assert.equal(switched.status, TIMER_STATUS.IDLE);
  assert.equal(switched.remainingSeconds, DEFAULT_BREAK_SECONDS);
  assert.equal(switched.activeTaskId, "task-1");
});

test("tickTimer emits completion exactly once on focus end and transitions to break without double increment", () => {
  const preset = applyTimerPreset(createDefaultTimerState(), "test");
  assert.equal(preset.ok, true);
  let state = startTimer(selectActiveTask(preset.state, "task-1"));

  let tickResult = tickTimer(state);
  assert.equal(tickResult.completedMode, null);
  assert.equal(tickResult.completedTaskId, null);
  assert.equal(tickResult.state.remainingSeconds, 2);

  tickResult = tickTimer(tickResult.state);
  assert.equal(tickResult.completedMode, null);
  assert.equal(tickResult.state.remainingSeconds, 1);

  tickResult = tickTimer(tickResult.state);
  assert.equal(tickResult.completedMode, TIMER_MODES.FOCUS);
  assert.equal(tickResult.completedTaskId, "task-1");
  assert.equal(tickResult.state.mode, TIMER_MODES.BREAK);
  assert.equal(tickResult.state.status, TIMER_STATUS.IDLE);
  assert.equal(tickResult.state.remainingSeconds, TEST_BREAK_SECONDS);

  const duplicateTick = tickTimer(tickResult.state);
  assert.equal(duplicateTick.completedMode, null);
  assert.equal(duplicateTick.completedTaskId, null);
  assert.equal(duplicateTick.state, tickResult.state);

  state = startTimer(tickResult.state);
  state = tickTimer(state).state;
  const breakComplete = tickTimer(state);
  assert.equal(breakComplete.completedMode, TIMER_MODES.BREAK);
  assert.equal(breakComplete.completedTaskId, null);
  assert.equal(breakComplete.state.mode, TIMER_MODES.FOCUS);
  assert.equal(breakComplete.state.status, TIMER_STATUS.IDLE);
  assert.equal(breakComplete.state.remainingSeconds, TEST_FOCUS_SECONDS);
});

test("validateTimerMinutes and setTimerDurations reject invalid inputs and block edits while running", () => {
  for (const badFocus of ["", "  ", "0", "-5", "1.5", "121", "abc"]) {
    const result = validateTimerMinutes(badFocus, "5");
    assert.equal(result.ok, false);
    assert.ok(result.error.length > 0);
  }
  for (const badBreak of ["", "0", "61", "2.5", "xyz"]) {
    const result = validateTimerMinutes("25", badBreak);
    assert.equal(result.ok, false);
    assert.ok(result.error.length > 0);
  }

  const valid = validateTimerMinutes("30", "10");
  assert.equal(valid.ok, true);
  assert.equal(valid.focusDurationSeconds, 1800);
  assert.equal(valid.breakDurationSeconds, 600);

  const updated = setTimerDurations(createDefaultTimerState(), 1800, 600);
  assert.equal(updated.ok, true);
  assert.equal(updated.state.remainingSeconds, 1800);

  const running = startTimer(updated.state);
  const blocked = setTimerDurations(running, 1200, 300);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.state, running);
});

test("active task switching preserves running countdown and deleting focused task resets timer", () => {
  const preset = applyTimerPreset(createDefaultTimerState(), "test").state;
  const started = startTimer(selectActiveTask(preset, "task-1"));
  const ticked = tickTimer(started).state;

  const switchedTask = selectActiveTask(ticked, "task-2");
  assert.equal(switchedTask.activeTaskId, "task-2");
  assert.equal(switchedTask.status, TIMER_STATUS.RUNNING);
  assert.equal(switchedTask.remainingSeconds, 2);

  const unselected = selectActiveTask(switchedTask, "task-2");
  assert.equal(unselected.activeTaskId, null);
  assert.equal(unselected.status, TIMER_STATUS.RUNNING);
  assert.equal(unselected.remainingSeconds, 2);

  const unrelatedDelete = reconcileDeletedTask(switchedTask, "task-999");
  assert.equal(unrelatedDelete, switchedTask);

  const activeDelete = reconcileDeletedTask(switchedTask, "task-2");
  assert.equal(activeDelete.activeTaskId, null);
  assert.equal(activeDelete.status, TIMER_STATUS.IDLE);
  assert.equal(activeDelete.remainingSeconds, TEST_FOCUS_SECONDS);
});

test("loadTimerState normalizes running to paused on reload, clears stale activeTaskId, and handles corrupt storage", () => {
  const storage = createMemoryStorage();
  const state = {
    mode: TIMER_MODES.FOCUS,
    status: TIMER_STATUS.RUNNING,
    focusDurationSeconds: 1800,
    breakDurationSeconds: 600,
    remainingSeconds: 1234,
    activeTaskId: "task-1"
  };
  assert.equal(saveTimerState(storage, state), true);

  const restored = loadTimerState(storage, new Set(["task-1", "task-2"]));
  assert.deepEqual(restored, {
    mode: TIMER_MODES.FOCUS,
    status: TIMER_STATUS.PAUSED,
    focusDurationSeconds: 1800,
    breakDurationSeconds: 600,
    remainingSeconds: 1234,
    activeTaskId: "task-1"
  });

  const restoredWithDeletedTask = loadTimerState(storage, new Set(["task-2"]));
  assert.equal(restoredWithDeletedTask.activeTaskId, null);
  assert.equal(restoredWithDeletedTask.status, TIMER_STATUS.PAUSED);

  const corruptStorage = createMemoryStorage({ [TIMER_STORAGE_KEY]: "{broken" });
  assert.deepEqual(loadTimerState(corruptStorage), createDefaultTimerState());

  const arrayStorage = createMemoryStorage({ [TIMER_STORAGE_KEY]: "[]" });
  assert.deepEqual(loadTimerState(arrayStorage), createDefaultTimerState());
});

test("applyQueryOverrides supports deterministic focusSeconds and breakSeconds without clobbering matching paused state", () => {
  const initial = createDefaultTimerState();
  const overridden = applyQueryOverrides(initial, "?focusSeconds=4&breakSeconds=2");
  assert.equal(overridden.focusDurationSeconds, 4);
  assert.equal(overridden.breakDurationSeconds, 2);
  assert.equal(overridden.remainingSeconds, 4);
  assert.equal(overridden.status, TIMER_STATUS.IDLE);

  const paused = {
    ...overridden,
    status: TIMER_STATUS.PAUSED,
    remainingSeconds: 2
  };
  const afterSameUrlReload = applyQueryOverrides(paused, "?focusSeconds=4&breakSeconds=2");
  assert.equal(afterSameUrlReload, paused);

  const invalidQuery = applyQueryOverrides(initial, "?focusSeconds=0&breakSeconds=abc");
  assert.equal(invalidQuery, initial);
});
