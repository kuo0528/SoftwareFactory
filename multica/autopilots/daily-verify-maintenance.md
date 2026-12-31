# Multica Autopilot: Daily Verification Map Maintenance

Configure in **Multica Desktop → Auto → New Autopilot**:

- **Name**: `Daily Verification Map Maintenance`
- **Assignee**: `Verifier`
- **Project**: `SoftwareFactory`
- **Execution mode**: `Create issue`
- **Schedule (Cron)**: `0 8 * * *` (Timezone: `Asia/Taipei`)

## Runbook (paste into Multica Autopilot Runbook)

```markdown
Run the daily verification drift maintenance routine for `kuo0528/SoftwareFactory`.

Follow `.agents/skills/maintain-verification/SKILL.md` strictly:
1. Inspect all commits merged to `main` in the last 24 hours.
2. Compare user-visible flows, routes, and CLI commands against `.agents/skills/verify-app/references/features/`.
3. Run `node verification/control-app.mjs doctor --json` and `npm run validate`.
4. Conclude with one of three statuses:
   - `clean`: Post a brief report and close the issue without creating a PR.
   - `changed`: Open a single `cleanup` PR modifying ONLY `.agents/skills/verify-app/` and `verification/`, with video proof.
   - `blocked`: Escalate to `Matcha` with exact failing logs. NEVER edit product code.
```
