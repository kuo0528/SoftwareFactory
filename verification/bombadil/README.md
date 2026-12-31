# Bombadil Property-Based UI Verification

[Bombadil](https://github.com/antithesishq/bombadil) autonomously explores your web or terminal UI to validate correctness properties and uncover edge-case crashes that scripted Playwright tests miss.

## Running Locally Against Your App

1. Install Bombadil following https://github.com/antithesishq/bombadil.
2. Start your application server locally (for example on `http://127.0.0.1:3000`).
3. Run via the factory lever:

```bash
node verification/control-app.mjs bombadil --url http://127.0.0.1:3000 --steps 200
```

Or run Bombadil directly with `--dry-run` first to verify command arguments:

```bash
node verification/control-app.mjs bombadil --url http://127.0.0.1:3000 --dry-run --json
```

## Required Evidence in PR

Include Bombadil's summary in the PR's **Verification Proof** block:

- Steps explored (e.g. `200 steps`)
- Invariants / properties checked (zero uncaught exceptions, zero HTTP 5xx responses, no dead-end freezes)
- Result (`PASS` or exact seed/repro trace if failed)
