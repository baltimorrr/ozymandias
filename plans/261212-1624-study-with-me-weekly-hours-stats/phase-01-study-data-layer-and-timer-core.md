---
phase: 1
title: Study data layer and timer core
status: completed
priority: P1
effort: 4-5h
dependencies: []
---

# Phase 1: Study data layer and timer core

> **As built (code-review follow-ups):** `useWeeklyTopUp` holds a lifetime Web Lock so only one tab applies top-ups, and writes the week marker before the balance (`writeStorage` now returns success). Settings Save uses `isBalanceChanged(previous, next)`, treating missing settings as 0/0, so a first save that only sets weekly hours keeps the balance. The Cancel button is `type="button"`. The hours/minutes fields are labelled "Starting balance (Reset restores it)". The vitest config is `vitest.config.mts`.

## Overview

Fix the quality gate, make localStorage reads consistent across components, make the countdown measure real time and allow overtime, then add the weekly top-up, per-type study logging, and the `weeklyHours` setting. Phases 2 and 3 build on these storage schemas.

## Context

- `src/hooks/useLocalStorage.ts`: each call holds its own `useState` copy, so `timeLeft` is held separately by `useStudyWithMe`, `useCountdown` and `Timer`, and a write in one doesn't update the others. Loading uses setState inside an effect, which fails `react-hooks/set-state-in-effect`.
- `src/hooks/useCountdown.tsx`: the interval is recreated every tick (deps include `timeLeft`); it decrements by 1 per tick (a background tab under-counts); there's no floor, so it goes negative and the display breaks.
- `src/lib/formatTime.ts`: `intervalToDuration` turns durations ≥ ~28 days into `months`, which are then dropped. Anything ≥ 672h displays wrong once the bank grows.
- `useStudyWithMe.onSubmit`: always resets `timeLeft` and stops the timer, even when only the background changed. That would wipe banked hours.
- `yarn lint` crashes (`FlatCompat` + `eslint-config-next@16`, "Converting circular structure to JSON"). Once fixed, these React Compiler rules are **errors**: `set-state-in-effect`, `refs` (no `ref.current` read/write during render), `purity` (no `Date.now()`/`new Date()` during render), `immutability`.
- File naming follows the repo convention (camelCase hooks/lib, PascalCase components), not kebab-case.

## Requirements

- Functional
  - Settings get `weeklyHours` (0–168, step 0.5). Saving only resets the balance when `hours`/`minutes` changed.
  - First load or visibility change in a new ISO week: `timeLeft += weeklyHours × 3600 × weeksElapsed`, applied exactly once.
  - The countdown measures wall-clock time, can go negative, and shows `+HH:MM:SS` in overtime.
  - Each elapsed second is added to `studyLog[localDate][selectedTypeId]`.
- Non-functional
  - All storage readers of a key stay in sync, in the same tab and across tabs.
  - Writes are read-modify-write against localStorage, never a stale React copy.
  - Lint-clean under the React Compiler rules.

## Architecture

### Storage schemas: `src/sections/study-with-me/lib/studyStorage.ts`

```ts
export const STORAGE_KEYS = {
  settings: "studyWithMe",      // existing
  timeLeft: "timeLeft",         // existing, seconds, may now be negative
  weeklyTopUp: "studyWeeklyTopUp",
  log: "studyLog",
  types: "studyTypes",
} as const;

export type StudySettings = { backgroundImage: string; hours: number; minutes: number; weeklyHours?: number };
export type WeeklyTopUpState = { lastWeekStart: string /* yyyy-MM-dd Monday */; targets: Record<string, number> /* weekStart -> hours */ };
export type StudyLog = Record<string /* yyyy-MM-dd */, Record<string /* typeId */, number /* seconds */>>;
export type StudyType = { id: string; name: string; archived?: boolean };
export type StudyTypesState = { types: StudyType[]; selectedId: string };

export const DEFAULT_TYPE: StudyType = { id: "general", name: "General" };
export const DEFAULT_TIME_LEFT_SECONDS = 12 * 60 * 60; // existing default
export const settingsToSeconds = (s?: StudySettings) => (Number(s?.hours || 0) * 60 + Number(s?.minutes || 0)) * 60;
export const readTimeLeft = () => readStorage<number>(KEYS.timeLeft) ?? (settingsToSeconds(readStorage(KEYS.settings)) || DEFAULT_TIME_LEFT_SECONDS);
export const readSelectedTypeId = () => readStorage<StudyTypesState>(KEYS.types)?.selectedId ?? DEFAULT_TYPE.id;
```

Type IDs (`general`, `t-<base36>`) are used as chart config keys in phase 3, which become CSS custom properties `--color-<id>`. Never use the type **name** as a key; names may contain spaces or CJK characters.

### Shared store: `src/hooks/useLocalStorage.ts` (rewrite, same public API)

- Module-level `readStorage<T>(key)` / `writeStorage<T>(key, value)`. Writes dispatch `new CustomEvent("local-storage", { detail: { key } })`.
- `useLocalStorage<T>(key, initialValue?)` uses `useSyncExternalStore`:
  - `subscribe`: listens to `storage` (other tabs) + `local-storage` (same tab), filtered by key.
  - `getSnapshot`: returns the **raw string** (`localStorage.getItem(key)`). Strings compare by value, so the snapshot is stable; parse with `useMemo([raw])`.
  - `getServerSnapshot`: `null`.
  - `isInitialized`: `useSyncExternalStore(noopSubscribe, () => true, () => false)`.
- Keep `{ value, getItem, setItem({ key, value }), isInitialized }` so `ActionPopover` and others keep working.

### Week + log math: `src/sections/study-with-me/lib/studyWeeks.ts` (pure, unit-tested)

```ts
toDateKey(d: Date): string                      // format(d, "yyyy-MM-dd"), local
getWeekStartKey(d: Date): string                // toDateKey(startOfISOWeek(d))
weeksBetween(fromKey: string, toKey: string)    // differenceInCalendarISOWeeks(parseISO(to), parseISO(from))
applyWeeklyTopUp(state: WeeklyTopUpState | undefined, weeklyHours: number, now: Date)
  : { changed: boolean; addSeconds: number; next: WeeklyTopUpState }
  // no state  -> changed, add 0, lastWeekStart = current, targets[current] = weeklyHours (if > 0)
  // n <= 0    -> unchanged (same week or clock moved backwards)
  // n > 0     -> add n * weeklyHours * 3600; targets[each new week] = weeklyHours; lastWeekStart = current
setWeeklyTarget(state, weeklyHours, now): WeeklyTopUpState   // on settings save; inits state if missing
addSecondsToLog(log: StudyLog, dateKey, typeId, seconds): StudyLog   // immutable
```

`parseISO("yyyy-MM-dd")` returns local midnight (unlike `new Date("yyyy-MM-dd")`, which is UTC). Always use `parseISO`.

### Countdown: `src/hooks/useCountdown.tsx` (rewrite)

```ts
export const MAX_TICK_GAP_MS = 2 * 60_000; // larger gap = device slept; do not count
export const computeElapsed = (deltaMs: number, carryMs: number) =>
  deltaMs <= 0 || deltaMs > MAX_TICK_GAP_MS
    ? { seconds: 0, carryMs: 0 }
    : { seconds: Math.floor((deltaMs + carryMs) / 1000), carryMs: (deltaMs + carryMs) % 1000 };

useCountdown({ storageKey, getInitialSeconds, onElapsed }) => {
  seconds,             // from useLocalStorage(storageKey); source of truth = localStorage
  display,             // formatSecondsToHMS(seconds) -> "+01:30:00" when negative
  isOvertime, isRunning, setIsRunning, toggle,
  setSeconds(v),       // writeStorage
  isInitialized,
}
```

- Mount effect: if the key is missing, `writeStorage(key, getInitialSeconds())`. This is a store write, not setState, so lint passes.
- Tick effect, deps `[isRunning, storageKey]`: local `let last = Date.now(), carry = 0`; a 1s `setInterval` computes elapsed, then `writeStorage(key, readStorage(key) - s)` and calls `onElapsedRef.current?.(s)`.
- `onElapsedRef` is updated in `useEffect(() => { ref.current = onElapsed })`, never during render.
- Up to ~2s can be lost per pause (the partial tick). Accepted.

### Weekly top-up: `src/sections/study-with-me/hooks/useWeeklyTopUp.ts`

An effect (enabled after init) runs `run()` on mount, every 60s, and on `visibilitychange` → visible. `run()` reads settings, top-up state and `readTimeLeft()` fresh, calls `applyWeeklyTopUp`, and if changed writes `timeLeft + addSeconds` and the next state. It is idempotent: a second run (StrictMode, another tab) sees the updated state and does nothing.

### Formatting: `src/lib/formatTime.ts`

Replace `intervalToDuration` with integer math on `Math.abs(seconds)`: hours unbounded, zero-padded. Prefix `+` when `seconds < 0` (overtime = studied beyond the bank).

## Related Code Files

- Modify: `eslint.config.mjs`, `package.json`, `src/hooks/useLocalStorage.ts`, `src/hooks/useCountdown.tsx`, `src/lib/formatTime.ts`, `src/sections/study-with-me/hooks/useStudyWithMe.ts`, `src/sections/study-with-me/ActionPopover.tsx`, `src/sections/study-with-me/Timer.tsx`, `src/sections/study-with-me/StudyWithMeContainer.tsx`
- Create: `vitest.config.ts`, `src/sections/study-with-me/lib/studyStorage.ts`, `src/sections/study-with-me/lib/studyWeeks.ts`, `src/sections/study-with-me/lib/studyWeeks.test.ts`, `src/lib/formatTime.test.ts`, `src/hooks/useCountdown.test.ts`, `src/sections/study-with-me/hooks/useWeeklyTopUp.ts`

## Implementation Steps

1. **Restore lint.** Replace `eslint.config.mjs` with the Next 16 native flat config:
   ```js
   import { defineConfig, globalIgnores } from "eslint/config";
   import nextVitals from "eslint-config-next/core-web-vitals";
   import nextTs from "eslint-config-next/typescript";
   export default defineConfig([...nextVitals, ...nextTs, globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"])]);
   ```
   Run `yarn lint` and record the baseline errors. Files rewritten in this phase must end clean. Untouched files: fix only if trivial, otherwise leave and list them.
2. **Add vitest.** `yarn add -D vitest`, `vitest.config.ts` (`environment: "node"`, alias `@` → `./src`), script `"test": "vitest run"`.
3. **Rewrite `useLocalStorage`** as above (useSyncExternalStore + exported `readStorage`/`writeStorage`). Check that `ActionPopover`, `Timer` and `useStudyWithMe` still compile against the same API.
4. **Rewrite `formatSecondsToHMS`** (signed, unbounded hours) and add `formatTime.test.ts`: `0 → 00:00:00`, `59`, `3600`, `1000h → 1000:00:00`, `-5400 → +01:30:00`.
5. **Create `studyStorage.ts`** (keys, types, defaults, `settingsToSeconds`, `readTimeLeft`, `readSelectedTypeId`, `addStudySeconds(typeId, seconds, now)` = read log → `addSecondsToLog` → write).
6. **Create `studyWeeks.ts` + tests** (see test matrix).
7. **Rewrite `useCountdown`** as above; export `computeElapsed` and test it (normal 1000ms, carry accumulation, 60s throttled tick counted, >2min gap dropped, negative delta dropped).
8. **Create `useWeeklyTopUp`.**
9. **Update `useStudyWithMe`:**
   - Use `useCountdown({ storageKey: KEYS.timeLeft, getInitialSeconds: readTimeLeft, onElapsed: (s) => addStudySeconds(readSelectedTypeId(), s, new Date()) })`.
   - Call `useWeeklyTopUp({ enabled: isStudyWithMeInitialized })`.
   - `onSubmit`: normalize numbers (clamp `weeklyHours` 0–168, `minutes` 0–59, `hours` ≥ 0). Reset balance + pause **only if** `!prev || hours/minutes changed`. If `weeklyHours` changed → `writeStorage(KEYS.weeklyTopUp, setWeeklyTarget(...))`.
   - Remove `console.log`. Title effect uses `countdown.display`.
10. **Update `ActionPopover`:** form type `StudySettings`; add a labelled "Study hours per week" number input (`min=0 max=168 step=0.5`). Label the existing hours/minutes row "Current balance" so the two fields aren't confused. Prefill includes `weeklyHours`.
11. **Update `Timer` / `StudyWithMeContainer`:**
    - Remove Timer's init effect and its own `timeLeft` storage hook.
    - Reset/Save call `countdown.setSeconds(settingsToSeconds(settings))` + pause (behavior unchanged).
    - Show a small "Overtime" label when `isOvertime`.
    - Pass the countdown object down instead of `timeStorage` math in the container.
12. Run `yarn test`, `yarn lint`, `yarn build`.

## Test Matrix (`studyWeeks.test.ts`)

| Case | Input | Expect |
|---|---|---|
| Week start Sunday night | 2026-12-13 23:59 | `2026-12-07` |
| Week start Monday midnight | 2026-12-14 00:00 | `2026-12-14` |
| Year boundary | `weeksBetween("2026-12-28", "2027-01-04")` | 1 |
| First run | state undefined, weekly 20 | changed, add 0, lastWeekStart = current |
| Same week | last = current | unchanged |
| One Monday | last = previous week, weekly 20 | add 72000, targets[current] = 20 |
| Missed 3 weeks | last = current − 3w | add 3 × 72000, 3 targets written |
| Clock backwards | last > current | unchanged |
| Weekly 0 | n = 2 | changed, add 0, lastWeekStart advanced |
| Overtime | balance −18000 + one top-up of 20h | 54000 (done in hook; test `applyWeeklyTopUp` add value) |
| Log accumulate | add 5s twice same date/type | 10, other keys untouched |

Use local-time constructors (`new Date(2026, 11, 13, 23, 59)`) so tests don't depend on the machine's timezone.

## Success Criteria

- [ ] `yarn lint` runs (no crash); touched files have 0 errors.
- [ ] `yarn test` green; `yarn build` green.
- [ ] Manual: existing `timeLeft` (e.g. 120h) survives the upgrade unchanged; set weekly 20 → change the system date to next Monday (or edit `studyWeeklyTopUp.lastWeekStart` back one week in DevTools) → reload → 140h, reload again → still 140h.
- [ ] Manual: run the timer with the tab in the background for 3 min → balance drops ~180s; `studyLog[today].general` grows by the same amount.
- [ ] Manual: change only the background image → Save → balance unchanged.
- [ ] Manual: set the balance to 1 minute, run past 0 → `+00:00:xx`, "Overtime" label, tab title `+00:00:xx | Study With Me`.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| React Compiler lint rules reject patterns (refs/purity) | Keep `Date.now()` and `ref.current` inside effects/handlers only; run lint after each step |
| Double top-up (StrictMode, two tabs, reload) | Fresh read-modify-write of state before adding; `applyWeeklyTopUp` returns unchanged for n ≤ 0; covered by tests |
| Losing an existing user's `timeLeft` on upgrade | Same key and unit; the init write only happens when the key is missing |
| Sleep counted as study | `MAX_TICK_GAP_MS` cap (2 min); browsers' throttled hidden-tab ticks (~1/min) stay under it |
| Two timer tabs both running → double count | Pre-existing; isRunning isn't persisted, so the user must start both. Documented, not handled |
| 2 localStorage writes/sec | Tiny payloads; `studyLog` grows ~365 keys/year, a few KB |

Rollback: revert the phase commit; storage stays compatible because the new keys are additive and `timeLeft` keeps its unit.
