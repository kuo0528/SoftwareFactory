---
name: verify-app
description: >-
  Use this skill to verify application behavior end-to-end against the
  behavior-level feature map, capture mandatory Playwright video proof, and run
  Bombadil property-based exploration before any PR moves to Needs You or Merged.
---

# Verify App

Verification is critical infrastructure. Never report success from a green build or passing unit tests alone.

## Workflow

### 1. Launch & Doctor

Run health checks first. A video recorded against a stale bundle is invalid evidence.

```bash
node verification/control-app.mjs doctor --json
```

Confirm exit code `0` and `"healthy": true` before driving any user path.

### 2. Scope Against Feature Map

1. Open [references/features/README.md](./references/features/README.md).
2. Match the PR diff to every affected feature file under `references/features/`.
3. For broad regression sweeps, walk `references/features/README.md` top to bottom.

### 3. Drive Real User Paths (Playwright + Video)

Exercise every reachable entry point plus success, cancel, error, empty, and reload-persistence paths listed in the matched feature file(s):

```bash
node verification/control-app.mjs verify --feature <feature-name>
```

Or invoke Playwright directly with mandatory video capture:

```bash
npx playwright test --config=verification/playwright.config.mjs
```

### 4. Adversarial Exploration (Bombadil)

After deterministic Playwright flows pass, run property-based exploration against the running app to uncover crashes, dead ends, and invariant violations:

```bash
node verification/control-app.mjs bombadil --url "${APP_URL:-http://127.0.0.1:3000}"
```

See `verification/bombadil/README.md` for custom properties and CI integration.

### 5. Evidence & Proof Bar

Do not submit "look, it opens" captures. Valid proof MUST show:

- **Fresh build**: `doctor` output timestamp matches the current commit SHA.
- **Trigger -> stable end state** in the same recording (`.webm` / `.mp4` attached to PR or uploaded CI artifact URL).
- **Observable side effects**, not just pixels: DOM assertions, HTTP/network status, or reload persistence.
- **Bombadil summary**: steps explored, invariants checked, zero unexpected failures.

### 6. Cleanup

```bash
node verification/control-app.mjs cleanup
```

Ensure `git status` has no stray screenshots, videos, or trace directories before finishing.
