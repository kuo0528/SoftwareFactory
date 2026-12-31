# FocusBoard Pomodoro Timer (MVP-2)

## Sub-features

- Default Pomodoro panel: Renders above the task list with `25:00` Focus / `05:00` Break defaults in `idle` state, mode switcher (`Focus` / `Break`), and `Start` / `Pause` / `Reset` controls.
- Custom durations & quick verification preset: Accepts integer Focus (`1–120` min) and Break (`1–60` min) settings with accessible validation (`role="alert"`, `data-testid="timer-error"`), plus `Standard (25m / 5m)` and `Quick Test (3s / 2s)` presets and optional `?focusSeconds=<N>&breakSeconds=<N>` query overrides.
- Task binding & pomodoro counter: Users can bind any task as the active focus target (`data-testid="task-focus"`), switch focus targets mid-countdown without resetting remaining time, or run in free-focus mode with no task selected.
- Automatic completion & persistence: Completing a Focus countdown stops the interval immediately, increments the focused task's `pomodoroCount` by `+1` in `focusboard.tasks.v1`, announces completion via `aria-live="polite"`, and transitions to Break (`idle`). Completing Break transitions back to Focus without incrementing `pomodoroCount`.
- Reload recovery & focused-task deletion: Reloading restores `focusboard.timer.v1` and `focusboard.tasks.v1` (normalizing an in-flight `running` timer to `paused` at its last saved `remainingSeconds` and clearing stale `activeTaskId`). Deleting the focused task stops and resets the timer to `idle` and clears `activeTaskId`.

## How to get to it (user POV)

1. Start FocusBoard locally (`npm start`) or via Playwright `webServer` and open `http://127.0.0.1:3000`.
2. Confirm the timer panel defaults to `Focus`, `Idle`, and `25:00`.
3. Submit an invalid duration (`0` minutes) and confirm an accessible error alert appears while preserving `25:00`; then apply valid custom minutes (`15` / `3`) and verify Focus and Break displays update.
4. Click `Quick Test (3s / 2s)` to set `00:03` Focus / `00:02` Break.
5. Add two tasks, bind the first task via `Focus`, start the timer, pause after ticking to `00:02`, switch focus to the second task, and resume until completion.
6. Confirm the second task's pomodoro badge increments from `0` to `1`, the timer switches to `Break` (`00:02`), and both persist after `page.reload()`.
7. Complete a Break countdown (confirming `pomodoroCount` stays `1`), verify reload-while-running normalizes to `Paused`, test `Reset`, and delete the focused task while running to confirm the timer resets cleanly to `Idle` and `Free focus`.

## Driving it with control-app / Playwright

```bash
node verification/control-app.mjs doctor --json
node verification/control-app.mjs verify --feature focusboard-timer
npx playwright test --config=verification/playwright.config.mjs --grep "focusboard-timer"
```

Selectors and assertions:

- Panel & status: `getByTestId('timer-panel')`, `getByTestId('timer-mode')` (`data-mode="focus"|"break"`), `getByTestId('timer-status')` (`data-status="idle"|"running"|"paused"`), `getByTestId('timer-display')` (`MM:SS` + `data-remaining-seconds`), `getByTestId('timer-active-task')`, `getByTestId('timer-announcement')` (`aria-live="polite"`), `getByTestId('timer-error')` (`role="alert"`).
- Controls & config: `getByTestId('timer-start')`, `getByTestId('timer-pause')`, `getByTestId('timer-reset')`, `getByTestId('timer-mode-focus')`, `getByTestId('timer-mode-break')`, `getByTestId('timer-preset-standard')`, `getByTestId('timer-preset-test')`, `getByTestId('timer-focus-minutes')`, `getByTestId('timer-break-minutes')`, `getByTestId('timer-apply-settings')`.
- Task row extensions: `getByTestId('task-item')` (`data-focused="true"|"false"`), `getByTestId('task-focus')` (`aria-pressed="true"|"false"`), `getByTestId('task-pomodoros')` (`data-pomodoro-count`).
- Persistence: Inspect `window.localStorage.getItem('focusboard.tasks.v1')` and `window.localStorage.getItem('focusboard.timer.v1')` across `page.reload()`.

Evidence required:

- Playwright `.webm` recording under `verification/artifacts/results/` showing 25/5 defaults, duration validation, Quick Test countdown, pause/resume/reset, task binding and switch, Focus completion incrementing `pomodoroCount` (`0 -> 1`), reload persistence, Break completion, and deleting a focused task.
- Zero `console.error` / `pageerror` events.

## Gotchas

- Never use fixed `waitForTimeout` sleeps; use `Quick Test (3s / 2s)` or `?focusSeconds=3&breakSeconds=2` and wait on observable `timer-display` / `timer-mode` / `task-pomodoros` assertions.
- Timer ticks update only the timer panel DOM (`renderTimer`) and never rebuild the task list DOM (`listEl`), avoiding focus loss or click races on task controls while the timer runs.
- Duration inputs and presets are intentionally disabled while `data-status="running"`; pause or reset the timer before changing durations.
- Corrupt `focusboard.timer.v1` JSON falls back safely to standard 25/5 `idle` state with `activeTaskId: null` and zero `pageerror`.
- Run `npm run verify:cleanup` before pushing so local `verification/artifacts/` are not committed.
