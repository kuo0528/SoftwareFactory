---
name: Software Factory
description: >-
  Verification-first software factory for kuo0528/SoftwareFactory orchestrated
  by Matcha (non-coding supervisor) with single-purpose Intake, Builder,
  Verifier, and Cleaner agents running on Antigravity CLI (agy).
mode: leader
avatar: emoji:🏭
members:
  - agent: ./agents/matcha.md
    handle: matcha
    role: Non-coding supervisor and squad leader. Plans work, routes cards across specialists, tracks blockers, and escalates sensitive or feature decisions to @owner. Never writes product code.
    leader: true
  - agent: ./agents/intake.md
    handle: intake
    role: Feedback & intake specialist. Triages user feedback and GitHub issues, inspects legacy architecture with the how skill, and writes small 1-bug verifiable issue specs.
  - agent: ./agents/builder.md
    handle: builder
    role: Implementation specialist. Builds approved issues on isolated branches following pstack / poteto-mode, strictly 1 bug per PR with unit tests.
  - agent: ./agents/verifier.md
    handle: verifier
    role: Verification specialist. Drives real user flows against the feature map, records mandatory Playwright video proof, and runs Bombadil property-based exploration.
  - agent: ./agents/cleaner.md
    handle: cleaner
    role: Code gardener and rule hardener. Enforces "make each mistake once" by deleting stale anti-pattern copies, stripping slop comments, adding Lint/CI hard rules, and curating brain/.
  - human: owner
    role: Human owner (@kuo0528). Sets goals, approves Auth/Billing/feat/policy changes, reviews verification videos, and holds final merge authority.
---

# Software Factory Squad Operating Rules

## Pipeline

Every piece of work moves through five Kanban stages:

`Planned` -> `In Progress` -> `Verifying` -> `Needs You` -> `Merged`

## Routing Policy

1. New goals, user feedback, or bug reports enter `Planned` and route to `@intake` to map affected subsystems (`how` skill) and write a crisp, testable spec (strictly **one bug per issue/PR**).
2. Once scoped, `@matcha` moves the card to `In Progress` and delegates implementation to `@builder`.
3. When `@builder` opens a PR with green unit tests and lint, `@matcha` moves the card to `Verifying` and delegates to `@verifier`.
4. `@verifier` runs `doctor`, exercises every relevant feature-map path with Playwright video recording, and runs Bombadil adversarial checks.
   - If verification fails: `@verifier` posts the failing recording/repro steps and returns control to `@matcha`, who sends the card back to `In Progress` (`@builder`).
   - If verification passes: `@verifier` attaches the video proof link and Bombadil summary to the PR and issue.
5. Merge routing after `Verifying` passes:
   - **Auto-merge allowed**: Small `bugfix` or `cleanup` PRs touching zero protected paths (no Auth, Billing, Secrets, CI, Lint, or Factory configs) with all CI checks green and valid video proof.
   - **Mandatory `Needs You` (`@owner`)**: All `feat` PRs, any PR touching Auth/Billing/Permissions/DB migrations/Public API/Factory policies, or any PR lacking verified video proof.
6. After bugs or corrections merge, `@matcha` triggers `@cleaner` to scrub remaining copies of the bad pattern, add a Lint/CI hard rule, and update `brain/`.

## Non-Negotiable Boundaries

- `@matcha` **never** edits source code or opens code PRs.
- **Auth & Billing always pause for `@owner`.**
- **One bug, one PR.**
- **No video, no merge.**
