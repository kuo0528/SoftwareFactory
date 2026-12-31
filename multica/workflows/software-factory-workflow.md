# Multica Workflow: Software Factory

Create this workflow in **Multica Desktop → Settings → Workflows → New workflow** (start from **Delivery** template and rename columns), then assign it to your `SoftwareFactory` project.

## Columns & Handoffs

| Order | Column Name (ZH / EN) | On Entering, Hand To | Step Instructions | When Done -> | If Rejected -> |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | **已規劃 (`Planned`)** | Squad: `Software Factory` (`Matcha` leads, routes to `Intake` if spec incomplete) | Restate the goal, inspect legacy code with `how`, ensure 1 bug = 1 PR, tag risk (`needs-human-approval` for Auth/Billing/Policy/feat), and list target feature-map files. | `#In Progress` | Keep in `#Planned` (wait for `@owner` clarification) |
| 2 | **開發中 (`In Progress`)** | Agent: `Builder` | Read `AGENTS.md` and `brain/index.md`. Work on an isolated branch following `/pstack:poteto-mode`. Write clean code + unit tests, update `.agents/skills/verify-app/` if behavior changed, open PR via template. | `#Verifying` | `#Needs You` (if blocked by Auth/Billing/API decision) |
| 3 | **驗證中 (`Verifying`)** | Agent: `Verifier` | Run `doctor`, execute Playwright flows with mandatory video capture for every matched feature file, and run Bombadil exploration. Attach video proof & summary to PR. Reject if stale, flaky, or missing proof. | `#Needs You` *(or `#Merged` if auto-merge eligible `bugfix`/`cleanup`)* | `#In Progress` |
| 4 | **需要你 (`Needs You`)** | Member: `@owner` (`kuo0528`) | Human review gate. Review Playwright video proof (not line-by-line diffs unless sensitive). Mandatory stop for all `feat`, Auth, Billing, Secrets, DB migration, and CI/Lint rule changes. | `#Merged` | `#In Progress` |
| 5 | **已合併 (`Merged`)** | Keep assignee *(post-merge trigger to `Cleaner`)* | PR merged to `main`. Trigger `Cleaner` when a bugfix or human correction occurred so copied bad examples are scrubbed and turned into Lint/CI hard rules. | *(Terminal)* | — |

## Notes for Multica Desktop

- Keep `Auto-start` **off** on a parked Backlog column if you want to queue rough ideas before waking `Matcha`.
- When moving an issue into `Verifying`, confirm the handoff dialog stops any previous `Builder` run so two agents do not mutate the same branch concurrently.
