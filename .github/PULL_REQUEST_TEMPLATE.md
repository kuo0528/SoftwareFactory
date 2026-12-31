## Linked Issue

<!-- Required: link exactly one issue (One Bug, One PR). Example: Fixes #12 or Refs SF-12 -->
Fixes #

## Scope Summary

- **PR Type** *(apply exactly one label: `bugfix`, `cleanup`, or `feat`)*:
- **What changed**:
- **Feature map file(s) covered**: `.agents/skills/verify-app/references/features/`

## Risk & Boundary Check

- [ ] Does NOT touch Auth, Login, OAuth, Sessions, RBAC, or Permissions
- [ ] Does NOT touch Billing, Payments, Checkout, Stripe, Invoices, or Subscriptions
- [ ] Does NOT modify CI workflows, Lint config, CODEOWNERS, or Factory rules
- [ ] *(If ANY box above is unchecked, apply `needs-human-approval` and route to `Needs You`.)*

## Verification Proof

<!-- Required before merge. For strictly docs-only changes under *.md / docs/ / brain/, write `video-exempt: docs-only`. -->

- [ ] Doctor passed on fresh commit SHA: ``
- **Playwright Video Proof URL / Attachment**:
- **Bombadil Exploration Summary**: *(steps explored, invariants verified, 0 failures — or `N/A (non-UI)`)*
- **Side Effects Checked**: *(DOM / network / persistence after reload)*

## Make Each Mistake Once

- [ ] Scanned repo for other copies of the fixed anti-pattern (or filed a follow-up card for `Cleaner`)
- [ ] Zero slop comments, zero `eslint-disable` / `@ts-ignore` suppressions
