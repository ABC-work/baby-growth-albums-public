# Work Progress Reporting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the `ABC-work/work-progress` reporting repository with a first daily report generator for Jack's weekly todos and local session progress.

**Architecture:** The report repository stores markdown reports and lightweight source indexes. A Python script scans Claude JSONL sessions and workspace files, then emits a daily markdown report without copying full private transcripts.

**Tech Stack:** GitHub CLI, Git, Python 3 standard library, Markdown.

---

### Task 1: Target Repository

**Files:**
- Create or clone: `/workspace/Jack/ABC-work/work-progress`

- [ ] **Step 1: Switch GitHub CLI to ABC-work**

Run:

```bash
gh auth switch --hostname github.com --user ABC-work
```

Expected: the active GitHub account is `ABC-work`.

- [ ] **Step 2: Create or clone the repository**

Run:

```bash
gh repo view ABC-work/work-progress --json nameWithOwner,url || gh repo create ABC-work/work-progress --private --description "Jack work progress reports"
gh repo clone ABC-work/work-progress /workspace/Jack/ABC-work/work-progress
```

Expected: `/workspace/Jack/ABC-work/work-progress/.git` exists.

### Task 2: Repository Scaffold

**Files:**
- Create: `/workspace/Jack/ABC-work/work-progress/README.md`
- Create: `/workspace/Jack/ABC-work/work-progress/todos/.gitkeep`
- Create: `/workspace/Jack/ABC-work/work-progress/daily/.gitkeep`
- Create: `/workspace/Jack/ABC-work/work-progress/weekly/.gitkeep`
- Create: `/workspace/Jack/ABC-work/work-progress/sources/.gitkeep`
- Create: `/workspace/Jack/ABC-work/work-progress/scripts/.gitkeep`

- [ ] **Step 1: Add directories and README**

Create the report directories and a README explaining report locations and privacy constraints.

- [ ] **Step 2: Commit scaffold**

Run:

```bash
git add README.md todos daily weekly sources scripts
git commit -m "chore: scaffold work progress reports"
```

Expected: one commit containing only the scaffold.

### Task 3: Daily Report Generator

**Files:**
- Create: `/workspace/Jack/ABC-work/work-progress/scripts/generate_daily_report.py`

- [ ] **Step 1: Implement session scanning**

The script reads `/root/.claude/projects/-workspace-Jack/*.jsonl`, extracts each session id, first user prompt, timestamps, and continuation summaries.

- [ ] **Step 2: Implement todo loading**

The script loads the current ISO week todo from `todos/YYYY-WW.md` when present.

- [ ] **Step 3: Implement markdown output**

The script writes `daily/YYYY-MM-DD.md` with overview, todo progress, project progress, blockers, next actions, and sources.

- [ ] **Step 4: Commit generator**

Run:

```bash
python3 scripts/generate_daily_report.py --date 2026-06-08
git add scripts/generate_daily_report.py daily sources
git commit -m "feat: add daily report generator"
```

Expected: the script runs successfully and creates a daily report.

### Task 4: Push

**Files:**
- Push commits in `/workspace/Jack/ABC-work/work-progress`

- [ ] **Step 1: Push to GitHub**

Run:

```bash
git push origin HEAD
```

Expected: `ABC-work/work-progress` contains the scaffold and generator.

### Self-Review

- Spec coverage: repository layout, daily format, semi-automatic mode, and source privacy are covered.
- Placeholder scan: no implementation placeholders are left in the plan.
- Scope check: cron automation is intentionally deferred until manual reports are reliable.
