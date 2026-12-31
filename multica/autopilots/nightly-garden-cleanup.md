# Multica Autopilot: Nightly Garden & Mistake-to-Rule Cleanup

Configure in **Multica Desktop → Auto → New Autopilot**:

- **Name**: `Nightly Garden Cleanup`
- **Assignee**: `Cleaner`
- **Project**: `SoftwareFactory`
- **Execution mode**: `Create issue`
- **Schedule (Cron)**: `0 2 * * *` (Timezone: `Asia/Taipei`)

## Runbook (paste into Multica Autopilot Runbook)

```markdown
Run the nightly code gardening and "make each mistake once" pass on `kuo0528/SoftwareFactory`.

1. Inspect PRs merged in the past 24 hours, especially `bugfix` PRs and any human review corrections.
2. Follow `.agents/rules/anti-slop.md` and `multica/software-factory/skills/mistake-to-rule/SKILL.md`:
   - Search the entire repo for leftover copies of any fixed anti-pattern.
   - Check for newly introduced slop comments, duplicated helpers, or `eslint-disable` / `@ts-ignore` suppressions.
   - Run `.agents/skills/meditate/SKILL.md` to prune stale notes in `brain/` and promote repeated lessons into hard rules.
3. Constraints:
   - One cleanup theme per PR (`cleanup` label).
   - Non-policy cleanup PRs (removing dead code / bad copies / slop comments) go through `Verifier` -> eligible for auto-merge when CI is green and video proof passes.
   - Any PR adding or changing ESLint rules, CI workflows, or policy checks MUST add `needs-human-approval` and wait in `Needs You` for `@kuo0528`.
```
