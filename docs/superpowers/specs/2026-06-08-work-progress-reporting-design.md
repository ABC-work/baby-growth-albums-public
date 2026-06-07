# Work Progress Reporting Design

## Goal

Create a lightweight reporting system for Jack's weekly todos and daily project progress. Reports are stored in the `ABC-work/work-progress` GitHub repository so progress can be reviewed over time.

## Sources

The generator reads local evidence in this order:

1. Claude workspace sessions from `/root/.claude/projects/-workspace-Jack/*.jsonl`
2. Project files and docs under `/workspace/Jack`
3. Git history and status for visible Jack projects
4. Omnara logs under `/root/.omnara/logs` as supporting run metadata only

Session content can contain sensitive details. The report repository stores summaries and source references, not full conversation transcripts.

## Repository Layout

The target repository is `ABC-work/work-progress`.

```text
todos/
  YYYY-WW.md
daily/
  YYYY-MM-DD.md
weekly/
  YYYY-WW.md
sources/
  session-index.json
scripts/
  generate_daily_report.py
```

## Daily Report Format

Each daily report includes:

- Date and covered time window
- Overall summary
- Weekly todo progress table
- Per-project progress
- Completed items
- Blockers and risks
- Suggested next actions
- Source references

## Operating Model

Initial mode is semi-automatic: Jack asks for a report, provides or updates the current weekly todo, and the agent generates the daily markdown report. After the manual process is reliable, a local cron-style script can be added to run the same generator daily and push updates when the container is available.

## GitHub Publishing

Use the `ABC-work` GitHub account and the `ABC-work/work-progress` repository. The local environment currently also has another GitHub account available, so commands must explicitly target the `ABC-work` repository to avoid publishing to the wrong account.

## Acceptance Criteria

- The target repository exists and can be cloned locally.
- The repository contains the expected report directories.
- A sample weekly todo file can be added.
- A daily report can be generated from Jack's local session records and workspace files.
- The generated report cites local session IDs or file paths without copying full private transcripts.
