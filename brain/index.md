# Brain Index

Persistent project memory vault (Obsidian-compatible). Read this index at the start of planning, debugging, and cleanup sessions.

## Structure

- [Engineering Principles](./principles.md) — Core laws governing this Software Factory.
- [Lessons Learned](./lessons/index.md) — Non-rule edge cases, architecture quirks, and post-mortem takeaways.
- [Plans](./plans/index.md) — Multi-step implementation plans (archived or pruned once shipped).

## Maintenance Loop

1. **After every non-trivial session or correction**: Run the `reflect` skill to capture durable lessons.
2. **Every time a lesson repeats twice**: Run the `meditate` skill and ask `cleaner` to convert it into an ESLint rule or CI check, then prune the redundant note.
