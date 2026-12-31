# FocusBoard Task List (MVP-1)

## Sub-features

- Primary happy path: Add daily focus tasks, toggle completion state, switch filters (`All` / `Active` / `Completed`), and delete tasks.
- Empty / initial state: Displays the empty state callout (`data-testid="task-empty"`) and `0 tasks remaining` counter (`data-testid="task-count"`).
- Cancel / error handling: Submitting a blank or whitespace-only title displays an accessible validation alert (`role="alert"`, `data-testid="task-error"`) and adds zero tasks.
- Persistence across reload: Task list, completion states, and backward-compatible `pomodoroCount` (defaults to `0` for legacy MVP-1 records) are saved in browser `localStorage` under `focusboard.tasks.v1` and restored cleanly after `page.reload()`.
- Healthcheck & zero-noise runtime: `GET /health` returns HTTP `200` with `{"status":"ok","app":"focusboard"}` and `GET /favicon.ico` returns `204` with zero `console.error` or `pageerror`.

## How to get to it (user POV)

1. Start FocusBoard locally (`npm start`) or let Playwright boot it via `webServer`, then open `http://127.0.0.1:3000`.
2. Attempt submitting whitespace in the task input and confirm the validation error banner appears without creating a task.
3. Add two focus tasks, check off the first task, and confirm the remaining counter updates from `2 tasks remaining` to `1 task remaining`.
4. Click `Active`, `Completed`, and `All` filter buttons and confirm `aria-pressed` and visible task rows match each filter.
5. Delete one task, reload the browser page, and confirm the remaining task and its state persist.

## Driving it with control-app / Playwright

```bash
node verification/control-app.mjs doctor --json
node verification/control-app.mjs verify --feature focusboard-tasks
npx playwright test --config=verification/playwright.config.mjs --grep "focusboard-tasks"
```

Selectors and assertions:

- Form & validation: `getByTestId('task-form')`, `getByTestId('task-input')`, `getByTestId('task-submit')`, `getByTestId('task-error')` (`role="alert"`).
- Task list & items: `getByTestId('task-list')`, `getByTestId('task-item')` (`data-completed`, `data-focused`), `getByTestId('task-toggle')`, `getByTestId('task-focus')` (`aria-pressed`), `getByTestId('task-pomodoros')` (`data-pomodoro-count`), `getByTestId('task-delete')`, `getByTestId('task-empty')`, `getByTestId('task-count')`.
- Filters: `getByTestId('filter-all')`, `getByTestId('filter-active')`, `getByTestId('filter-completed')` (`aria-pressed="true"|"false"`).
- Persistence: Verify `window.localStorage.getItem('focusboard.tasks.v1')` before and after `await page.reload()`.

Evidence required:

- Playwright `.webm` recording under `verification/artifacts/results/` showing empty state, blank-title error, create, toggle, filter, delete, and reload persistence.
- Zero `console.error` / `pageerror` events.

## Gotchas

- `verification/playwright.config.mjs` automatically starts `npm start` and polls `/health`, reusing an existing local server when `CI` is unset. If another process occupies port `3000`, set `APP_URL` and `PORT` consistently or stop the stale process.
- Browser `localStorage` is isolated per Playwright `BrowserContext`; do not rely on cross-test state sharing.
- Corrupt or non-array `focusboard.tasks.v1` JSON falls back to an empty list rather than throwing a `pageerror`.
- Run `npm run verify:cleanup` before pushing so local `verification/artifacts/` are not committed.
