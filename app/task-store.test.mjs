import assert from "node:assert/strict";
import test from "node:test";
import {
  FILTERS,
  STORAGE_KEY,
  addTask,
  countRemaining,
  deleteTask,
  filterTasks,
  incrementTaskPomodoro,
  loadTasks,
  saveTasks,
  toggleTask
} from "./public/task-store.mjs";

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

test("addTask trims title and creates an active task record with zero pomodoros", () => {
  const result = addTask([], "  Ship FocusBoard MVP-2  ", {
    id: "task-1",
    createdAt: "2026-12-31T01:00:00.000Z"
  });

  assert.equal(result.ok, true);
  assert.equal(result.error, "");
  assert.equal(result.tasks.length, 1);
  assert.deepEqual(result.task, {
    id: "task-1",
    title: "Ship FocusBoard MVP-2",
    completed: false,
    createdAt: "2026-12-31T01:00:00.000Z",
    pomodoroCount: 0
  });
});

test("addTask rejects blank and whitespace-only titles without mutating tasks", () => {
  const existing = [
    {
      id: "task-1",
      title: "Existing task",
      completed: false,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 0
    }
  ];

  for (const invalidTitle of ["", "   ", "\t\n", null, undefined]) {
    const result = addTask(existing, invalidTitle);
    assert.equal(result.ok, false);
    assert.ok(result.error.length > 0);
    assert.equal(result.task, null);
    assert.deepEqual(result.tasks, existing);
  }
});

test("toggleTask and deleteTask update tasks immutably and preserve pomodoroCount", () => {
  const initial = [
    {
      id: "t1",
      title: "First",
      completed: false,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 3
    },
    {
      id: "t2",
      title: "Second",
      completed: false,
      createdAt: "2026-12-31T01:01:00.000Z",
      pomodoroCount: 1
    }
  ];

  const toggled = toggleTask(initial, "t1");
  assert.equal(initial[0].completed, false);
  assert.equal(toggled[0].completed, true);
  assert.equal(toggled[0].pomodoroCount, 3);
  assert.equal(toggled[1].completed, false);
  assert.equal(countRemaining(toggled), 1);

  const afterDelete = deleteTask(toggled, "t1");
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, "t2");
  assert.equal(countRemaining(afterDelete), 1);
});

test("incrementTaskPomodoro increments only the matching task immutably", () => {
  const initial = [
    {
      id: "t1",
      title: "First",
      completed: false,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 0
    },
    {
      id: "t2",
      title: "Legacy without count",
      completed: false,
      createdAt: "2026-12-31T01:01:00.000Z"
    }
  ];

  const incrementedFirst = incrementTaskPomodoro(initial, "t1");
  assert.equal(initial[0].pomodoroCount, 0);
  assert.equal(incrementedFirst[0].pomodoroCount, 1);
  assert.equal(incrementedFirst[1], initial[1]);

  const incrementedLegacy = incrementTaskPomodoro(incrementedFirst, "t2");
  assert.equal(incrementedLegacy[1].pomodoroCount, 1);

  const missing = incrementTaskPomodoro(incrementedLegacy, "unknown-id");
  assert.equal(missing, incrementedLegacy);
});

test("filterTasks returns matching subsets for all, active, and completed", () => {
  const tasks = [
    {
      id: "t1",
      title: "Active item",
      completed: false,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 0
    },
    {
      id: "t2",
      title: "Done item",
      completed: true,
      createdAt: "2026-12-31T01:01:00.000Z",
      pomodoroCount: 2
    }
  ];

  assert.deepEqual(filterTasks(tasks, FILTERS.ALL).map((t) => t.id), ["t1", "t2"]);
  assert.deepEqual(filterTasks(tasks, FILTERS.ACTIVE).map((t) => t.id), ["t1"]);
  assert.deepEqual(filterTasks(tasks, FILTERS.COMPLETED).map((t) => t.id), ["t2"]);
});

test("saveTasks and loadTasks preserve backward compatibility with MVP-1 records and survive corrupt storage", () => {
  const storage = createMemoryStorage();
  const tasks = [
    {
      id: "t1",
      title: "Persist me",
      completed: true,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 4
    }
  ];

  assert.equal(saveTasks(storage, tasks), true);
  assert.equal(storage.getItem(STORAGE_KEY), JSON.stringify(tasks));
  assert.deepEqual(loadTasks(storage), tasks);

  const corruptStorage = createMemoryStorage({ [STORAGE_KEY]: "{not-valid-json" });
  assert.deepEqual(loadTasks(corruptStorage), []);

  const nonArrayStorage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify({ tasks: [] }) });
  assert.deepEqual(loadTasks(nonArrayStorage), []);

  const mixedStorage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([
      { id: "legacy", title: "  Legacy MVP-1  ", completed: false, createdAt: "2026-12-31T01:00:00.000Z" },
      { id: "negative", title: "Negative count", completed: false, pomodoroCount: -2 },
      { id: "float", title: "Float count", completed: false, pomodoroCount: 1.5 },
      { id: "string", title: "String count", completed: false, pomodoroCount: "3" },
      { id: "valid-count", title: "Valid count", completed: true, pomodoroCount: 5 },
      { id: "", title: "Bad id", completed: false },
      { id: "bad-title", title: "   ", completed: false },
      { id: "bad-bool", title: "Bad completed", completed: "yes" },
      null
    ])
  });
  assert.deepEqual(loadTasks(mixedStorage), [
    {
      id: "legacy",
      title: "Legacy MVP-1",
      completed: false,
      createdAt: "2026-12-31T01:00:00.000Z",
      pomodoroCount: 0
    },
    {
      id: "negative",
      title: "Negative count",
      completed: false,
      createdAt: "",
      pomodoroCount: 0
    },
    {
      id: "float",
      title: "Float count",
      completed: false,
      createdAt: "",
      pomodoroCount: 0
    },
    {
      id: "string",
      title: "String count",
      completed: false,
      createdAt: "",
      pomodoroCount: 0
    },
    {
      id: "valid-count",
      title: "Valid count",
      completed: true,
      createdAt: "",
      pomodoroCount: 5
    }
  ]);
});
