---
phase: 3
title: Weekly stats dashboard
status: completed
priority: P2
effort: 3h
dependencies:
  - 1
---

# Phase 3: Weekly stats dashboard

> **As built (user change 2026-12-12):** the dashboard is a **modal** (`src/sections/study-with-me/StudyStatsDialog.tsx`, shadcn Dialog on `@radix-ui/react-dialog`) opened from the chart icon top-right of the timer page, not the `/study-with-me/dashboard` route or a new tab. `StudyDashboard` is lazy-loaded with `next/dynamic` on first open. Because it shares the timer page, the balance stays current (top-up runs there) and the "Back to timer" link was dropped. The "Average / week" card's detail reads "Over N weeks". The route-, new-tab- and cross-tab-specific items below are superseded.

## Overview

Add a `/study-with-me/dashboard` route that groups `studyLog` into ISO weeks. It shows summary cards, a 12-week stacked bar chart by learning type with the weekly target line (shadcn `chart` / recharts), and a table of all weeks. It updates live while the timer runs in another tab.

## Requirements

- Functional
  - Summary cards:
    - **This week**: studied `Xh Ym` / target, %.
    - **Last week**: same as This week.
    - **Avg / week**: average over the 12-week window, counting weeks from the first logged week onward.
    - **Balance**: `timeLeft`, shown with `+` in overtime.
  - Chart: last 12 ISO weeks, including empty ones, oldest on the left. X axis `MMM d` (week start). Y axis in hours. One stacked bar segment per type. Tooltip shows hours to 1 decimal. Legend. Dashed `ReferenceLine` at the current `weeklyHours` when > 0.
  - Table, newest first, covering every week with data plus the current week:
    - Range `Dec 7 – Dec 13, 2026`.
    - Total, target, % achieved.
    - Per-type breakdown chips.
  - Week target = `studyWeeklyTopUp.targets[weekStart] ?? settings.weeklyHours ?? 0`.
  - Archived types still appear in history with their names.
  - Empty state: "No study time logged yet — start the timer." plus a link to `/study-with-me`.
  - On the timer page, a top-right icon link (`ChartColumnIcon`, `aria-label="Weekly stats"`) opens the dashboard in a **new tab** (`target="_blank" rel="noopener"`), so a running timer keeps running.
- Non-functional: no `Date.now()`/`new Date()` during render (purity rule); responsive down to mobile width.

## Architecture

### Aggregation: add to `src/sections/study-with-me/lib/studyWeeks.ts` (pure, tested)

```ts
export type WeekSummary = { weekStart: string; totalSeconds: number; byType: Record<string, number> };

aggregateWeeks(log: StudyLog, nowMs: number, opts?: { weeks?: number }): WeekSummary[]
  // weeks given  -> exactly that many consecutive weeks ending at the current week, gaps filled with 0
  // weeks omitted -> every week from the earliest logged week to the current week
formatHoursMinutes(seconds): string   // "12h 30m", "45m", "0m"
```

### Current time: `src/hooks/useNow.ts`

A `useSyncExternalStore` minute clock. The cached `number` is updated in the subscribe interval; the server snapshot is `0`. It returns epoch ms, and components derive dates inside `useMemo`. This keeps `Date.now()` out of the render body. Verify with lint; if `useMemo(() => new Date(nowMs))` is still flagged, pass `nowMs` into the pure helpers and let them build dates.

### Components

- `src/app/study-with-me/dashboard/page.tsx`: server component with `metadata.title = "Study Stats"`, renders `<StudyDashboard />`.
- `src/sections/study-with-me/dashboard/StudyDashboard.tsx` (`"use client"`):
  - Reads `KEYS.log`, `KEYS.types`, `KEYS.weeklyTopUp`, `KEYS.settings`, `KEYS.timeLeft` via `useLocalStorage`. The shared store from phase 1 already subscribes to the `storage` event, so it updates live.
  - Shows the `Spinner` until `isInitialized`.
  - Builds the summaries with `useMemo` and lays out the cards (existing `Card`), chart, and table.
- `src/sections/study-with-me/dashboard/WeeklyStudyChart.tsx`:
  - `ChartConfig` keyed by **type id**. Label = type name; color = `PALETTE[indexInTypesArray % PALETTE.length]`.
  - Palette: `var(--chart-1)`…`var(--chart-5)` plus 3 extra `oklch(...)` values.
  - Includes only types with seconds > 0 in the window.
  - Data rows `{ week: "Dec 7", [typeId]: hours }`.
- `src/sections/study-with-me/dashboard/WeeklyStudyTable.tsx`: plain Tailwind table (no new shadcn table component).

## Related Code Files

- Create: `src/components/ui/chart.tsx` (via shadcn CLI), `src/hooks/useNow.ts`, `src/app/study-with-me/dashboard/page.tsx`, `src/sections/study-with-me/dashboard/StudyDashboard.tsx`, `src/sections/study-with-me/dashboard/WeeklyStudyChart.tsx`, `src/sections/study-with-me/dashboard/WeeklyStudyTable.tsx`
- Modify: `package.json` / `yarn.lock` (recharts), `src/sections/study-with-me/lib/studyWeeks.ts` + `studyWeeks.test.ts`, `src/sections/study-with-me/StudyWithMeContainer.tsx` (stats link next to the settings icon)

## Implementation Steps

1. `npx shadcn@latest add chart` (yarn is detected from `yarn.lock`). Check the installed `recharts` major:
   - If **2.x** on React 19.1: add `"resolutions": { "react-is": "19.1.0" }` to `package.json` (the lockfile currently resolves `react-is@16.13.1`), then `yarn install`.
   - If **3.x**: confirm the generated `chart.tsx` type-checks; if the shadcn template targets 2.x types, follow the shadcn chart docs' recharts v3 notes.
   - Gate: `yarn build` passes before continuing.
2. Add `aggregateWeeks` + `formatHoursMinutes` with tests:
   - 12-week window fills gaps.
   - Log on Sunday 23:59 vs Monday 00:00 lands in different weeks.
   - Year boundary week (2026-12-28 → 2027-01-03) aggregates together.
   - Per-type sums.
   - "All weeks" mode starts at the earliest log.
3. `useNow.ts`.
4. `WeeklyStudyChart.tsx`, `WeeklyStudyTable.tsx`, `StudyDashboard.tsx`, `page.tsx`.
5. Stats link in `StudyWithMeContainer.tsx` (Next `Link`, new tab).
6. `yarn test`, `yarn lint`, `yarn build`.

## Success Criteria

- [ ] `/study-with-me/dashboard` renders without hydration warnings; a fresh browser shows the empty state.
- [ ] After a seeded `studyLog` in DevTools (3 weeks, 2 types, one archived), the chart shows 12 bars with correct stacks, the archived type is still labelled, and the target line appears at `weeklyHours`.
- [ ] With the timer running in tab A and the dashboard open in tab B, "This week" increases without a reload.
- [ ] Type names with spaces/CJK ("learning chinese", "中文") render in the legend and tooltip, and the colors resolve (no invalid CSS var).
- [ ] Clicking the stats link while the timer runs keeps tab A counting.
- [ ] Layout has no horizontal scroll at 375px width (the chart is responsive and the table scrolls inside its own container).

## Risk Assessment

| Risk | Mitigation |
|---|---|
| recharts / React 19 peer mismatch | Explicit version check + `react-is` resolution step; `yarn build` gate |
| CSS var keys from user-entered names | Keys are type ids (`general`, `t-xxxx`), never names |
| Color shifts when types change | Index in the `types` array, which is append-only (archive, never delete) |
| Hydration mismatch (localStorage on server) | Client component, server snapshot `null`/`0`, spinner until `isInitialized` |
| Bundle size (+recharts) | Only imported by the dashboard route; the timer page bundle is unaffected |
