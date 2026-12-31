---
name: verify-app
description: >-
  Run fresh-build doctor checks, drive the behavior-level feature map under
  .agents/skills/verify-app/references/features/, record mandatory Playwright
  video proof, and run Bombadil property-based testing.
---

# Verify App (Multica Bundled Skill)

Follow the repository's canonical verification runbook at `.agents/skills/verify-app/SKILL.md`:

1. Run `node verification/control-app.mjs doctor --json` and confirm `"healthy": true` on the current commit SHA.
2. Open `.agents/skills/verify-app/references/features/README.md` and read every feature file impacted by the PR.
3. Run Playwright with video recording enabled (`npx playwright test --config=verification/playwright.config.mjs`).
4. Run Bombadil exploration against the running build (`verification/bombadil/README.md`).
5. Attach video proof URL/artifact + doctor SHA + Bombadil summary to the PR. If any check fails or video is missing, reject back to `In Progress`.
6. Run `node verification/control-app.mjs cleanup` to keep the working tree spotless.
