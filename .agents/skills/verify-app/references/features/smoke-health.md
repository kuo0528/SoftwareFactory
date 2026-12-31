# Smoke & Health

## Sub-features

- App/server responds cleanly to health checks.
- Initial view renders without uncaught page errors or failed critical network requests.
- Page reload preserves baseline healthy state.

## How to get to it (user POV)

1. Open the app root URL (`APP_URL`, default `http://127.0.0.1:3000`).
2. Confirm the main content landmark renders without error banners.
3. Reload the page and confirm the view remains stable.

## Driving it with control-app / Playwright

```bash
node verification/control-app.mjs doctor --json
npx playwright test verification/tests/smoke.spec.mjs --config=verification/playwright.config.mjs
```

Evidence required:

- Playwright `.webm` recording showing initial load and reload.
- Zero `console.error` / `pageerror` events.

## Gotchas

- If no web application server is running yet in this template repository, `doctor` reports `appServer: "not-configured"` and smoke tests validate the verification harness configuration until your app entry point is wired into `.multica/environments.toml`.
