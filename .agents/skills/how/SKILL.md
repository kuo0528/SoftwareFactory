---
name: how
description: >-
  Explain how an existing or legacy subsystem works before anyone modifies it.
  Produces a grounded architectural map with exact file paths, data flow, entry
  points, invariants, and risk zones.
---

# How (Architecture Explainer)

Invoke this skill before editing unfamiliar, legacy, or cross-cutting code so no agent guesses behavior or silently breaks hidden invariants.

## Rules

- **Read-only**: Never modify source files while running `how`.
- **Evidence-only**: Cite exact file paths, symbol names, and line numbers. Never speculate about code you did not read.
- **Flag high-risk zones**: Explicitly highlight any Auth, Billing, persistence, concurrency, or CI guardrail coupling.

## Output Format

1. **Purpose (2 sentences max)**: What this subsystem owns and what it intentionally does NOT own.
2. **Entry Points & Call Graph**: Exact files/functions where execution enters and flows through.
3. **State & Side Effects**: Databases, files, network calls, queues, or external services touched.
4. **Invariants & Footguns**: Implicit assumptions, ordering constraints, or legacy quirks.
5. **Verification Surface**: Which feature file(s) in `.agents/skills/verify-app/references/features/` cover this subsystem.
