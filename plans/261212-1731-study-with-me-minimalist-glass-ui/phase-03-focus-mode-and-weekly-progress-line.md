---
phase: 3
title: Focus mode and weekly progress line
status: completed
priority: P2
effort: 2h
dependencies:
  - 1
---

# Phase 3: Focus mode and weekly progress line

## Overview

Two small extras the user picked:
- **Focus mode:** while the timer runs and the user is idle for 3s, all chrome fades out and the cursor hides. Only the timer, the overtime caption and the progress line stay.
- **Weekly progress line:** a caption under the timer, "3h 30m of 20h this week".

## Requirements

- Focus mode
  - Enabled only while running.
  - Idle = 3s with no `pointermove`, `pointerdown`, `keydown`, `touchstart`, `wheel` or `focusin`. Any of these restores the chrome immediately.
  - Never fades while a popover or dialog is open.
  - Faded chrome gets `pointer-events-none` but stays in the DOM and focusable. A Tab keydown counts as activity and brings it back.
  - `motion-reduce:transition-none`.
- Progress line
  - Shows `"{studied} of {target}h this week"`, or `"{studied} this week"` when the target is 0.
  - Studied = this ISO week's total from `studyLog`; target = `studyWeeklyTopUp.targets[thisWeek] ?? settings.weeklyHours`.
  - Updates live while the timer runs.

## Architecture

### Pure helpers: add to `src/sections/study-with-me/lib/studyWeeks.ts` (unit-tested)

```ts
export const getWeekTargetHours = (targets: Record<string, number> | undefined, weekStart: string, weeklyHours: number) =>
  targets?.[weekStart] ?? weeklyHours;

export const formatWeekProgress = (studiedSeconds: number, targetHours: number) =>
  targetHours > 0
    ? `${formatHoursMinutes(studiedSeconds)} of ${targetHours}h this week`
    : `${formatHoursMinutes(studiedSeconds)} this week`;
```

Reuse `getWeekTargetHours` in `StudyDashboard` (replaces its inline `topUp?.targets?.[weekStart] ?? weeklyHours`), so both use the same rule.

### `src/sections/study-with-me/hooks/useWeekProgress.ts`

Built from `useNow()`, `useLocalStorage` for log / weeklyTopUp / settings, `aggregateWeeks(log, nowMs, 1)[0]` and `getWeekTargetHours`. Returns the formatted string, or `null` while `nowMs === 0`. Wrap it in `useMemo` keyed on `[log, topUp, settings, nowMs]`. Log writes happen every second, so the caption refreshes as minutes accrue.

### `src/hooks/useIdle.ts` (generic)

```ts
const ACTIVITY_EVENTS = ["pointermove", "pointerdown", "keydown", "touchstart", "wheel", "focusin"] as const;
const OPEN_OVERLAY = "[data-slot='popover-content'], [role='dialog']";

/** True after `timeoutMs` without user activity, only while `enabled`. */
export const useIdle = (timeoutMs: number, enabled: boolean) => {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.querySelector(OPEN_OVERLAY)) schedule(); // keep chrome while an overlay is open
        else setIdle(true);
      }, timeoutMs);
    };
    const onActivity = () => { setIdle(false); schedule(); };
    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, onActivity, { passive: true }));
    schedule();
    return () => {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, onActivity));
      setIdle(false); // runs in the cleanup callback, not the effect body
    };
  }, [enabled, timeoutMs]);
  return enabled && idle;
};
```

If `react-hooks/set-state-in-effect` flags the cleanup call, drop it. The returned `enabled && idle` already hides stale state while disabled, and the activity that re-starts the timer (Space keydown / click) resets it to false once listeners attach. Verify by pausing while idle, then starting again: the chrome must stay visible for 3s.

### Wiring

- `StudyWithMeContainer`:
  - `const chromeHidden = useIdle(3000, countdown.isRunning);`
  - `const fade = cn("transition-opacity duration-500 motion-reduce:transition-none", chromeHidden && "pointer-events-none opacity-0");`
  - Apply `fade` to the top bar; pass it to `Timer` as `chromeClassName`.
  - Add `chromeHidden && "cursor-none"` on the root.
- `Timer`:
  - Apply `chromeClassName` to the break row, controls row and hint.
  - Render `useWeekProgress()` as `<p className={glass.caption}>` under the display, above the controls.
  - The display, the overtime caption and the progress line never fade.

## Related Code Files

- Create: `src/hooks/useIdle.ts`, `src/sections/study-with-me/hooks/useWeekProgress.ts`
- Modify: `src/sections/study-with-me/lib/studyWeeks.ts` + `studyWeeks.test.ts`, `src/sections/study-with-me/StudyWithMeContainer.tsx`, `src/sections/study-with-me/Timer.tsx`, `src/sections/study-with-me/dashboard/StudyDashboard.tsx`
- Update: `docs/design-guidelines.md` (focus-mode motion rule, progress caption)

## Implementation Steps

1. Add `getWeekTargetHours` + `formatWeekProgress` with tests:
   - Target from `targets`, falling back to weekly hours.
   - "of 20h" vs no-target wording.
   - 0m case.
2. Use `getWeekTargetHours` in `StudyDashboard`.
3. `useWeekProgress`; render the caption in `Timer`.
4. `useIdle`; wire the fade into the container and `Timer`.
5. Browser check (playwright-core script in the scratchpad):
   - Start, wait 3.5s: top bar `opacity` is 0 and the cursor is hidden.
   - Move the mouse: chrome back within one frame.
   - Open settings while running, wait 5s: chrome still visible.
   - Pause: chrome visible.
   - Reduced motion (`page.emulateMedia({ reducedMotion: "reduce" })`): no transition.
   - Run 60s+: the progress line advances by 1m.
6. `yarn lint`, `npx tsc --noEmit`, `yarn test`. Update the guidelines doc.

## Success Criteria

- [ ] Focus mode fades/restores as specified, never while an overlay is open, never while paused.
- [ ] Space still toggles while chrome is hidden (the keydown both toggles and restores the chrome).
- [ ] Progress line matches the dashboard's "This week" card value and target.
- [ ] New helper tests pass; the dashboard target logic shares the helper.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Chrome hides while the user reads a popover | Overlay check reschedules instead of hiding |
| Hidden chrome confuses users | Fades only while running and idle; any input restores it instantly |
| `focusin` on the window doesn't fire for portal elements | Portals are still in `document`; window-level listeners catch them. Verify in the browser check |
| Per-second re-renders of the progress caption | String compare in React; trivial cost |
