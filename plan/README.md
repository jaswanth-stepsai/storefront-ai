# plan/

`docs/` says what the system **is**; `plan/` says what we are **doing**, what's **next**, what's **missing**. Agents and humans keep it current as part of every change.

```
plan/
  README.md         this file
  STATUS.md         one-screen snapshot: current phase, next up, blockers. Read first.
  roadmap.md        all phases in order with status
  phases/           one file per phase: goal, tasks checklist, done-when
  backlog.md        ideas not scheduled yet
  gaps.md           unknowns, risks, missing pieces (open -> resolved)
  dependencies.md   every third-party package/tool, with reason
  manual-checks.md  things only a human can test
  decisions/        NNNN-slug.md, never rewritten, superseded by a new one
  research/         notes from docs / reference repos
  log/              YYYY-MM.md dated progress log, newest on top
```

Status values: `todo` · `next` · `doing` · `blocked` · `done` · `dropped`. Checklists use `- [ ]` / `- [x]`.

## Rules
1. Start of work: read `STATUS.md`, then the current phase file.
2. Out-of-scope ideas go to `backlog.md`, not code.
3. Unknowns and risks go to `gaps.md` immediately; resolve with date + answer.
4. A phase is done only when all its "Done when" items are true; then update `roadmap.md`.
5. Decisions: new file, status `proposed | accepted | superseded by NNNN`.
