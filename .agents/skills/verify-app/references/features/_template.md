# <Feature Name>

## Sub-features

- Primary happy path:
- Empty / initial state:
- Cancel / error handling:
- Persistence across reload:

## How to get to it (user POV)

1. Navigate to `<route or entry point>`.
2. Interact with `<visible control / shortcut>`.
3. Observe `<expected visible outcome + side effect>`.

## Driving it with control-app / Playwright

```bash
node verification/control-app.mjs doctor --json
npx playwright test --config=verification/playwright.config.mjs --grep "<feature-tag>"
```

Selectors and assertions:

- Trigger: `getByRole('button', { name: '...' })`
- Settled state: `expect(page.getByTestId('...')).toBeVisible()`
- Persistence: `await page.reload()` and re-assert state.

## Gotchas

- List flaky timing points, required test fixtures, auth/billing boundaries (must escalate to human), or misleading visual states that usually lie.
