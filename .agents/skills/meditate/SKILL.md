---
name: meditate
description: >-
  Periodic memory hygiene skill. Audits brain/ against active skills and lint
  rules, promotes recurring lessons into hard CI/Lint rules, and prunes stale or
  contradictory notes.
---

# Meditate

Run periodically (via Cleaner's nightly Autopilot or weekly review) to keep `brain/` lean and high-signal.

## Steps

1. Read `brain/index.md`, `brain/principles.md`, `brain/lessons/index.md`, and `brain/plans/index.md`.
2. Check every entry in `brain/lessons/`:
   - If the pattern appeared more than once and can now be checked mechanically -> propose a `cleanup` PR adding an ESLint / CI rule, then delete the prose note once the rule merges.
   - If the note contradicts current code or references removed files -> prune it.
3. Check `brain/plans/`: remove plans whose PRs have already merged.
4. Verify no contradictions exist between `AGENTS.md`, `.agents/rules/`, `.agents/skills/`, and `brain/principles.md`.
5. Run `npm run validate` to ensure all links and manifests stay valid.
