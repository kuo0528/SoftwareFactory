---
trigger: always_on
description: Enforce "make each mistake once" hygiene, ban explanatory band-aid comments, and push checks into automated tooling.
---

# Anti-Slop & Mistake Elimination Rules

1. **The Codebase Is Agent Memory**: Agents imitate existing patterns in the repository. When fixing a bug caused by a bad pattern, scan the entire repository and remove or fix all remaining copies of that pattern in a follow-up cleanup PR.
2. **Hard Checks Over Prose**: Never leave a warning only in a comment or doc when it can be enforced by ESLint, TypeScript types, schema validation, or a CI check.
3. **No Band-Aid Comments**: Do not write narrating comments (`// increment counter`), justification comments for workarounds, or leftover TODO hacks. Write self-explanatory identifiers and small functions instead.
4. **No Suppressions Without Owner Approval**: Never add `eslint-disable`, `@ts-ignore`, or `@ts-expect-error` to silence a failing check. Fix the root cause or escalate to `Needs You`.
5. **No Leftover Scratch Files**: Remove temporary plans, screenshots, or debug dumps from the working tree before opening a PR.
