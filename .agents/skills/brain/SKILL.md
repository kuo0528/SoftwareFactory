---
name: brain
description: >-
  Read and maintain the persistent markdown memory vault under brain/. Use when
  looking up historical decisions, project principles, or recording durable
  non-rule knowledge.
---

# Brain (Persistent Memory Vault)

`brain/` is the repository's Obsidian-compatible long-term memory.

## Read Protocol

Before starting non-trivial planning or debugging:

1. Read `brain/index.md` and `brain/principles.md`.
2. Scan `brain/lessons/index.md` for topics relevant to the files you are about to touch.

## Write Protocol

- Keep entries short, factual, and dated (`YYYY-MM-DD`).
- Include the concrete symptom, root cause, and actionable takeaway.
- Never store secrets, tokens, or transient scratch notes in `brain/`.
- If a lesson can be enforced by ESLint, types, or CI, route it to `cleaner` as a hard rule instead of leaving it only in `brain/`.
