---
trigger: always_on
description: Hard factory guardrails for Auth/Billing protection, PR scope discipline, and verification proof requirements.
---

# Factory Guardrails

## Protected Paths (Mandatory Human Sign-Off)

Any change touching files matching these patterns MUST carry the `needs-human-approval` label and MUST NOT auto-merge:

- Authentication & authorization: `**/auth/**`, `**/login/**`, `**/oauth/**`, `**/session/**`, `**/rbac/**`, `**/permissions/**`, `**/*auth*`
- Billing & payments: `**/billing/**`, `**/payment/**`, `**/payments/**`, `**/checkout/**`, `**/stripe/**`, `**/invoice/**`, `**/subscription/**`, `**/*billing*`, `**/*payment*`
- Security & factory governance: `.github/workflows/**`, `.github/CODEOWNERS`, `scripts/check-pr-policy*`, `eslint.config.*`, `AGENTS.md`, `.agents/rules/**`, `multica/software-factory/**`

## PR Discipline

- Exactly **one bug or one cleanup target per PR**.
- PR descriptions must use `.github/PULL_REQUEST_TEMPLATE.md` without deleting required sections.
- Never claim success from a green build alone; prove runtime behavior through `.agents/skills/verify-app/`.

## Auto-Merge Eligibility

A PR qualifies for night-shift auto-merge **only** when ALL conditions hold:

1. Type label is `bugfix` or `cleanup` (never `feat`).
2. Zero protected paths modified and no `needs-human-approval` label.
3. All required CI checks pass (`factory-gate`).
4. Verification proof section includes a valid video proof link/artifact reference and `verified-video` check passes.
