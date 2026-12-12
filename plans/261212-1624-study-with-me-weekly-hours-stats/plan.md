---
title: >-
  Study With Me: weekly hours bank, learning types, space hotkey, weekly stats
  dashboard
description: >-
  Weekly study-hour quota auto-added every Monday, per-type study logging, Space
  to start/pause, user-managed learning types, and a weekly stats dashboard
  (shadcn chart).
status: completed
priority: P2
created: 2026-12-12T00:00:00.000Z
---

# Study With Me: weekly hours bank, learning types, space hotkey, weekly stats dashboard

## Overview

The `/study-with-me` countdown (`timeLeft`, seconds, localStorage only, no backend) becomes a **study-hours bank**:

- User sets **weekly hours** (e.g. 20). On the first visit of each new ISO week (Monday 00:00 local), the bank gets `weeklyHours × weeks elapsed` (e.g. 120h → 140h).
- Every second the timer runs is **logged per day + learning type**. A dashboard at `/study-with-me/dashboard` aggregates by week.
- **Space** toggles start/pause (buttons stay).
- **Learning-type dropdown**: user adds/removes/selects types (Programming, Chinese, …).

## Decisions (confirmed with user 2026-12-12)

| Topic | Decision |
|---|---|
| Scope | HOLD: 4 features + timer fixes they depend on |
| Balance at 0 | Keep counting into **overtime** (negative balance, shown `+HH:MM:SS`); next Monday top-up adds to it (−5h + 20h = 15h) |
| Chart | shadcn `chart` component (adds `recharts`) |
| Week start | ISO week, Monday 00:00 **local time** (date-fns `startOfISOWeek`) |
| Top-up on first setup | No retroactive top-up; the first top-up comes on the next Monday (matches the 120h → 140h example) |
| Missed weeks | Add one quota per Monday missed (3 weeks away → +3 × weekly) |
| Type delete | Archive (hidden from dropdown, history kept on dashboard) |
| Dashboard | **Modal** on the timer page (user change 2026-12-12), no separate route; the timer keeps running underneath; recharts is lazy-loaded on first open |
| Type dropdown | Top-left of the timer page (user change 2026-12-12) |
| Multi-tab top-up | A lifetime Web Lock (`study-weekly-top-up`) lets only one tab apply top-ups, because cross-tab localStorage writes propagate asynchronously (from code review) |

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Study data layer and timer core](./phase-01-study-data-layer-and-timer-core.md) | Completed |
| 2 | [Timer controls space hotkey and learning types](./phase-02-timer-controls-space-hotkey-and-learning-types.md) | Completed |
| 3 | [Weekly stats dashboard](./phase-03-weekly-stats-dashboard.md) | Completed |

Phase 1 blocks 2 and 3. Phases 2 and 3 are independent (they only share the storage schemas defined in phase 1).

## Acceptance Criteria

- [x] `weeklyHours` setting persists; first load in a new ISO week adds `weeklyHours × weeksElapsed` to the balance **exactly once** (reload-, StrictMode- and multi-tab-safe).
- [x] Balance can go negative; display shows `+HH:MM:SS` + "Overtime" label; tab title follows.
- [x] Display is correct above 672h (current `intervalToDuration` drops months).
- [x] Each running second is logged under the selected type for the local date; switching type mid-run routes later seconds to the new type.
- [x] Background tab does not under-count; laptop sleep (gap > 2 min) is not counted as study.
- [x] Space toggles start/pause; buttons still work; Space inside inputs/popovers/the stats modal types normally; "click Start, then press Space" pauses (one toggle, not two).
- [x] Types: add / select / archive, persisted; always ≥1 active type; duplicate names rejected (case-insensitive).
- [x] Dashboard modal: summary cards, 12-week stacked bar chart by type with weekly-target line, weekly table; live-updates while the timer runs.
- [x] Saving settings no longer resets the balance unless hours/minutes changed (including the first save); Cancel no longer submits.
- [ ] `yarn lint`, `yarn test` pass (43 tests); `yarn build` still to be run by the user (a shell hook blocks it for the agent).

## Dependencies

- No other plans exist in `plans/`; no cross-plan dependencies.
- New deps: `vitest` + `vite` (dev), `recharts` 3.8 + `react-is` 19.1.0 (pinned to match React; bump together), `@radix-ui/react-dialog`. Removed unused `@eslint/eslintrc`.
- The shadcn CLI generated `import { cn } from "cn"` and installed stray `cn` / `radix-ui` packages; these were removed and the imports pointed at `@/lib/utils` / `@radix-ui/react-dialog`.

## Open Questions

- Timer "Reset" (and the identical "Save") button sets the balance back to the configured hours/minutes, which wipes accumulated weekly top-ups. Behavior kept as is; consider a confirm dialog or removing the duplicate "Save" button later.
- Pomodoro / Short Break / Long Break buttons are non-functional; left untouched.
- Chart target line uses the current weekly target; cards/table use each week's recorded target.
- Reports: `reports/code-review-261212-1624-study-with-me-implementation-report.md`, `reports/tester-261212-1624-study-with-me-browser-verification-report.md`.
