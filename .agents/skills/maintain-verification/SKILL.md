---
name: maintain-verification
description: >-
  Daily maintenance skill that detects drift between merged product changes and
  the verification feature map under .agents/skills/verify-app/. Never edits
  product code.
---

# Maintain Verification Skill

Use this skill on scheduled Autopilot runs to keep `.agents/skills/verify-app/` accurate as the codebase evolves.

## Strict Scope Boundary

- **ONLY** modify files under `.agents/skills/verify-app/` and `verification/`.
- **NEVER** modify product source code, Auth/Billing code, or CI guardrails.

## Steps

1. Inspect commits merged into `main` over the past 24 hours:
   ```bash
   git log --since="24 hours ago" --stat --no-merges
   ```
2. Compare changed routes, components, CLI subcommands, and user flows against `.agents/skills/verify-app/references/features/`.
3. Run `node verification/control-app.mjs doctor --json` and `npm run validate`.
4. Conclude with exactly one outcome:
   - `clean`: No drift detected. Post a short summary and exit without opening a PR.
   - `changed`: Drift detected. Update affected feature files and/or Playwright selectors in a single `cleanup`-labeled PR confined strictly to `.agents/skills/verify-app/` and `verification/`.
   - `blocked`: Environment or broken product behavior prevents verification. Open a `bugfix` issue for `matcha` explaining the exact failure; do not patch product code yourself.
