# Feature Map

Behavior-level inventory of every user-visible capability in this repository. Agents read only the feature file(s) relevant to a PR instead of scanning the entire codebase.

## Baseline Preconditions

- Run `node verification/control-app.mjs doctor --json` first and confirm a fresh build.
- Prefer ARIA roles, accessible names, and `data-testid` / `data-action-id` selectors over brittle CSS classes.
- Wait on observable end states, never arbitrary fixed sleeps.
- Record both the user trigger and the stable resulting state in the same Playwright video.
- Verify side effects (DOM attributes, network calls, persistence after reload), not pixels alone.
- Keep feature map files updated in the same PR whenever UI or user behavior changes.

## Regression Sweep Order

Walk this list top to bottom for full verification sweeps:

1. [smoke-health](smoke-health.md): Application boot, health check, zero console errors, baseline navigation.
2. [focusboard-tasks](focusboard-tasks.md): Daily focus task list CRUD, blank-title validation, status filters, and localStorage reload persistence.
3. [focusboard-timer](focusboard-timer.md): Pomodoro focus/break timer, Start/Pause/Reset, custom durations & quick verification preset, task binding, pomodoro count persistence, and reload recovery.

## Adding New Features

Copy [`_template.md`](./_template.md) into a new file in this folder and add it to the sweep order above. Every feature file MUST keep the exact four H2 headings:

- `Sub-features`
- `How to get to it (user POV)`
- `Driving it with control-app / Playwright`
- `Gotchas`
