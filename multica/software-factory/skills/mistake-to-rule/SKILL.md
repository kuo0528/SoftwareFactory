---
name: mistake-to-rule
description: >-
  Enforce "make each mistake once": after a bugfix, scrub all copied bad
  examples across the repository, encode the constraint into ESLint or CI, and
  record non-automatable context in brain/.
---

# Mistake-to-Rule Remediation Loop

Execute these four steps in order whenever a bug or repeated agent correction occurs:

1. **Identify the Root Anti-Pattern**: Name the exact code pattern or omission that caused the mistake.
2. **Scrub Every Copy**: Search the repository (`rg`) for all remaining instances of that bad pattern and remove or migrate them in a focused `cleanup` PR so agents stop copying it.
3. **Add a Hard Rule**:
   - Prefer an ESLint rule in `eslint.config.mjs`, a structural check in `scripts/validate-factory.mjs`, or a PR policy rule in `scripts/check-pr-policy.mjs`.
   - Because rule/CI edits modify protected paths, label that PR `cleanup` + `needs-human-approval` for `@kuo0528`.
4. **Update `brain/` Only for Non-Rule Nuance**: If the lesson cannot yet be checked mechanically, follow `.agents/skills/reflect/SKILL.md` to record a concise dated note in `brain/lessons/index.md`. Periodically run `.agents/skills/meditate/SKILL.md` to prune stale notes.
