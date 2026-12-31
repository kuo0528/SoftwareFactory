---
name: reflect
description: >-
  Run after completing a task or receiving a correction from the owner. Captures
  durable lessons in brain/lessons/ or flags candidates for hard Lint/CI rules.
---

# Reflect

Run this at the end of a session or immediately after a human correction so the factory never repeats the same mistake.

## Steps

1. Review what failed, what required human correction, or what non-obvious codebase quirk slowed execution.
2. Classify each finding:
   - **Automatable (Hard Rule Candidate)**: Can be caught by ESLint, type-checking, schema validation, or `scripts/check-pr-policy.mjs`? Create a follow-up `cleanup` task for `cleaner` to add the hard rule and scrub existing bad examples.
   - **Non-Automatable (Judgment / Context)**: Append a concise dated entry to `brain/lessons/index.md` (or a linked topic note under `brain/lessons/`).
3. Keep `brain/index.md` updated if new files were created.
4. Skip writing anything if the session produced no durable new knowledge.
