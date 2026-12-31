# SoftwareFactory Operating Manual (Antigravity CLI + Multica)

This repository runs as a verification-first **Software Factory** orchestrated by **Multica** and executed by **Antigravity Coding Agent CLI (`agy`)**.

## Core Architecture

- **Human Owner (`@kuo0528`)**: Sets goals, approves architecture and sensitive changes, reviews verification videos, and owns final judgment.
- **Matcha (Supervisor / Squad Leader)**: Writes **zero product code**. Breaks approved goals into Kanban issues, dispatches specialists, enforces pipeline transitions, and escalates decisions to `Needs You`.
- **Specialists (One Bot, One Job)**:
  - `intake` (Feedback Bot): Triages user feedback and GitHub issues, maps legacy architecture with the `how` skill, and writes verifiable 1-bug specs.
  - `builder` (Builder Bot): Implements approved issues on isolated branches following `pstack` (`/pstack:poteto-mode`), one bug per PR.
  - `verifier` (Verifier Bot): Drives real user paths via `.agents/skills/verify-app/`, records Playwright video proof, and runs Bombadil property-based exploration.
  - `cleaner` (Cleaner / Gardener Bot): Enforces "make each mistake once" — removes copied bad patterns, strips slop comments, adds Lint/CI hard rules, and updates `brain/`.

## Kanban Pipeline

`Planned` → `In Progress` → `Verifying` → `Needs You` → `Merged`

## Non-Negotiable Guardrails

1. **Auth & Billing Require Human Approval**: Any PR touching authentication, authorization, sessions, permissions, billing, payments, checkout, secrets, CI gates, or lint policy MUST stop at `Needs You` and wait for `@kuo0528`.
2. **One Bug, One PR**: Never bundle unrelated fixes or refactors into one PR.
3. **No Video, No Merge**: Every PR affecting runtime behavior or UI MUST include verifiable Playwright video/artifact evidence against a fresh build (`doctor` clean) and Bombadil exploration summary.
4. **Night-Shift Auto-Merge Scope**: Only `bugfix` and `cleanup` PRs that do NOT touch Auth/Billing/Policy paths, pass all CI checks, and pass video proof verification are eligible for auto-merge. All `feat` PRs wait for human approval.
5. **Hard Rules Beat Soft Rules**: Whenever an agent repeats a mistake, fix the instance, delete every stale copy of the anti-pattern in the codebase, and encode the constraint into ESLint or GitHub Actions CI. Put non-automatable lessons in `brain/`.

## Session Startup Protocol

1. Read `brain/index.md` and `brain/principles.md` before planning or editing code.
2. If touching unfamiliar code, invoke the `how` skill first.
3. If `pstack` is installed (`agy plugin install https://github.com/backnotprop/pstack`), follow `/pstack:poteto-mode` and honor `~/.agents/pstack-models.md` tier mappings.
4. Before reporting completion, run `npm run validate` and `npm test`, plus the relevant feature checks in `.agents/skills/verify-app/`.
