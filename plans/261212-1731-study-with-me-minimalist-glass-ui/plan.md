---
title: 'Study With Me: minimalist frosted-glass UI'
description: >-
  Restyle /study-with-me (timer, settings popover, type dropdown, stats modal)
  as a calm frosted-glass UI over the background photo, add focus mode and a
  weekly progress line.
status: completed
priority: P2
created: 2026-12-12T00:00:00.000Z
---

# Study With Me: minimalist frosted-glass UI

## Overview

The current page mixes three button weights, has no scrim (white text on a bright sky), uses tiny 16px icons with no hit area, heavy bold proportional digits that shift every second, and default white shadcn panels that clash with the full-bleed photo. This plan restyles every study-with-me surface in one **frosted-glass** language and records it in `docs/design-guidelines.md` (the doc CLAUDE.md names as the UI source of truth; it does not exist yet).

Restyle only. No behavior or storage changes, except the two extras below.

## Decisions (user, 2026-12-12)

| Topic | Decision |
|---|---|
| Direction | **A. Frosted glass**: keep the photo with a dark scrim. Chrome is translucent `white/10` glass with `backdrop-blur`, icon buttons, and an extra-light timer |
| Declutter | **Nothing removed** (no option picked). Break buttons, Reset + Save and the Space hint stay but get quieter styles. Only the "Promodoro" → "Pomodoro" typo is fixed |
| Extras | **Focus mode**: while running, chrome fades after 3s idle and returns on activity. **Weekly progress line**: "3h 30m of 20h this week" under the timer |
| Surfaces | Timer page, settings popover, type dropdown, stats modal + dashboard |
| Fonts | Keep Poppins (already loaded, all weights); no new font. Digits rendered in fixed-width cells |

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Glass foundation and timer page](./phase-01-glass-foundation-and-timer-page.md) | Completed |
| 2 | [Overlays settings types and stats in glass](./phase-02-overlays-settings-types-and-stats-in-glass.md) | Completed |
| 3 | [Focus mode and weekly progress line](./phase-03-focus-mode-and-weekly-progress-line.md) | Completed |

Phase 1 blocks 2 and 3 (shared `glass.ts` tokens and the new page layout). Phases 2 and 3 both edit `dashboard/StudyDashboard.tsx` (2: glass styles, 3: shared target helper), so run them in order.

## Acceptance Criteria

- [ ] One visual language across the timer page, popovers, dropdown and stats modal; no default white panels remain.
- [ ] Timer digits don't shift horizontally as seconds change; the timer scales from 375px to 1440px+ without overflow.
- [ ] Text contrast on the default (bright) background: timer/body ≥ 4.5:1 and captions ≥ 4.5:1 where they sit (scrim tuned and checked on a screenshot).
- [ ] Every icon control has a ≥ 40px hit area, an aria-label, and a visible focus ring.
- [ ] Focus mode: while running and idle 3s, chrome fades (cursor hidden); any pointer/keyboard/touch/focus activity restores it; never fades while a popover or dialog is open; no fade animation under `prefers-reduced-motion`.
- [ ] Weekly progress line shows this week's studied time and target (or just the time when no target), and updates as the timer runs.
- [ ] No behavior regressions: Space toggle, start/pause, Reset/Save, settings save/cancel, type add/archive, stats modal, overtime display. Accessible names stay stable (`Start`/`Pause`, `Weekly stats`, `Learning type: …`, `Cancel`, placeholder `Background Image URL`).
- [ ] `docs/design-guidelines.md` documents the tokens and component rules actually used.
- [ ] `yarn lint`, `yarn test`, `npx tsc --noEmit` pass; `yarn build` run by the user.

## Dependencies

- Builds on the **uncommitted** implementation from `261212-1624-study-with-me-weekly-hours-stats` (completed). Commit that work first so the redesign diff reviews on its own.
- No new packages.

## Open Questions

- Declutter was left unanswered. If removing the dead break buttons or merging the identical Reset/Save is wanted later, it is a one-line change each in `Timer.tsx`.
- The Next.js dev indicator (bottom-left "N") shows only in dev; hide it with `devIndicators: false` if it bothers you (not in scope).

## As built (2026-12-12)

Differences from the plan, all found while checking screenshots:
- Overlay `bg-black/45` instead of 35%. Quiet text raised to `white/85` (buttons) and `white/80` (captions). The mode buttons over the hazy sky measured 3.1:1 before the change and 4.55:1 after (5.88:1 at 375px). The type pill measures 6.2:1, the hint 9.1:1 and the timer 10.4:1.
- Timer size is `clamp(3.25rem,14vw,11rem)`, not `4.5rem/15vw`, so `120:00:00` fits at 375px.
- The top bar sits on `z-20`. At `z-10` the full-screen `<main>` covered it and blocked clicks.
- The type dropdown and stats dialog had their trigger and panel restyled together in one pass, which covers part of phase 2.
- Reduced motion is handled with `motion-reduce:transition-none` (`transition-property: none`).

Verification: `npx tsc --noEmit` and `yarn lint` clean. `yarn test` 5 files / 46 tests passing. Headless Chrome screenshots at 1280 and 375 with no overflow, and the last digit stays at the same x position across ticks. 17/17 focus-mode and progress-line checks pass with no console errors. The code-reviewer and tester subagents were skipped at the user's request. `yarn build` has not been run.
