# Code Review: Study With Me weekly hours bank, types, space hotkey, dashboard

## Scope

- Files: 9 modified (excluding yarn.lock) and 20 untracked (src + vitest config). About 365 lines added and 200 removed in tracked files, plus about 1,850 new lines (around 350 of them are the generated `chart.tsx`).
- Focus: the uncommitted diff on `main`, checked against plan `261212-1624-study-with-me-weekly-hours-stats`.
- Checks I ran myself: `yarn lint` (exit 0), `npx tsc --noEmit` (exit 0), and `vitest run` under 5 timezones (America/New_York, Europe/London, Pacific/Auckland, America/Sao_Paulo, Pacific/Kiritimati): 40/40 pass in each. I also checked `differenceInCalendarISOWeeks` across DST transitions in 4 zones and it is correct. `yarn build` was not run because a hook blocks it.

## Overall assessment

The design is solid. Every storage write reads fresh data first, the week math is pure and well tested, the snapshot passed to `useSyncExternalStore` is a string so it stays stable, and server/hydration snapshots give no hydration mismatch. All 8 requested behaviors are implemented. I found no critical issues. One real regression in item 7 can wipe the bank on the main onboarding path for the new feature. The "multi-tab-safe" claim in the acceptance criteria holds for tabs that run one after another, but not for tabs that run at the same moment.

## Critical

None.

## Important

### 1. The first settings Save still wipes the bank (item 7 regression for users without saved settings)
`src/sections/study-with-me/hooks/useStudyWithMe.ts:72-73`: `balanceChanged = !previous || ...`
- **Scenario:** a new user, or an existing user who always relied on the 12h default and never saved settings, studies until the balance is 10h. They open settings, which show hours 0 and minutes 0 because the sync effect returns early when nothing is stored. They set "Study hours per week" to 20 and click Save. `previous` is undefined, so the code runs `setSeconds(0)` and stops the timer. The 10h balance becomes `00:00:00`. Setting the weekly target for the first time is exactly the flow this feature adds, and the code comment at line 70 says it "must not wipe accumulated weekly hours".
- **Fix:** remove `!previous ||` and compare against `Number(previous?.hours || 0)` and `Number(previous?.minutes || 0)`. A first Save with 0/0 then keeps the bank, and a first Save with real hours still sets it. Add a unit test by extracting a pure `shouldResetBalance(previous, next)`.

### 2. A weekly top-up can be applied twice when two timer tabs run at the same moment
`src/sections/study-with-me/hooks/useWeeklyTopUp.ts:23-39`
- The plan's risk table claims a fresh read-modify-write makes two tabs safe. That only holds when the tabs run one after another. In Chrome, each renderer process has its own cached copy of localStorage, and other processes see a write later, not immediately (Firefox behaves similarly). Two tabs that call `run()` within that delay both read the old `lastWeekStart` and both add the quota.
- **Realistic trigger:** two `/study-with-me` tabs are open, for example the original tab plus one opened from the dashboard's "Back to timer" link (see minor #4). The laptop sleeps Sunday night. On wake, the overdue 60s interval fires in both tabs at about the same time, and the bank gets +40h instead of +20h. The same window also lets a running tab's 1s tick (`useCountdown.tsx:68-70`) overwrite a top-up made in another tab, so the top-up is lost.
- Likelihood is low, but this breaks an explicit acceptance criterion and corrupts the balance. It is a different issue from the accepted "both tabs started → double count" risk: here the tabs only need to be open.
- **Fix:** let one tab own top-ups. `navigator.locks.request("study-weekly-top-up-leader", () => new Promise(() => {}))` holds the lock for the tab's lifetime, and only the tab holding it runs `run()`. Wrapping each `run()` in a short lock narrows the race but does not remove it, because the cached localStorage copy can still be out of date when the next tab gets the lock. Otherwise, correct the plan's risk table to describe the remaining risk.

### 3. (Pre-existing, but it now undermines item 7) Settings "Cancel" submits the form
`src/sections/study-with-me/ActionPopover.tsx:124-130`: the `Button` has no `type`, so inside the `<form>` it defaults to `submit`. The shadcn `Button` sets no default type.
- **Scenario:** the user edits weekly hours or the balance hours, then clicks Cancel. The popover closes, but Radix keeps it mounted for the exit animation, so the form is still in the page and the submit still fires. Their edits are saved and, if hours or minutes changed, the bank is reset. This is very likely; please confirm with one click in a browser.
- **Fix:** add `type="button"` to the Cancel button. One line.

## Minor

1. **The "Current balance" label is wrong.** `ActionPopover.tsx:60-62`. The hours/minutes fields show the configured starting value (what Reset restores), not the live balance. After top-ups and study the popover might say 120h 0m while the timer shows 87:12:33. Also, typing the shown value again does nothing, because it counts as unchanged. Rename the label to "Starting balance (Reset restores this)", or prefill from `countdown.seconds` and compare against that.
2. **Weekly top-up order is "at least once" (the quota may be added more than once), not "at most once".** `useWeeklyTopUp.ts:32-35` writes `timeLeft` before the `studyWeeklyTopUp` marker, and `writeStorage` swallows `QuotaExceededError`. If the marker write fails, for example because the user pasted a multi-MB `data:` URL as the background and storage is near its quota, every 60s run adds another quota. Write the marker first, or have `writeStorage` return a boolean and stop when it fails.
3. **The dashboard Balance can be out of date.** `StudyDashboard.tsx:68,107`. Only the timer page runs `useWeeklyTopUp`. If the user opens only the dashboard on Monday, it shows last week's balance until the timer page loads. Either run the (idempotent) hook on the dashboard too, after fixing #2, or note the limitation.
4. **"Back to timer" starts a second timer instance.** `StudyDashboard.tsx:125-130,179`. The dashboard opens in a new tab, so this link loads a second timer page in that tab, which makes Important #2 and the accepted double-count risk more likely. Consider removing the link, or showing "Close this tab" text (`window.close()` works for tabs opened by script, not by `target=_blank`).
5. **Long gaps are dropped without any notice.** `useCountdown.tsx:163-172`. Any gap over 2 min is treated as sleep: a frozen or discarded tab, a mobile browser in the background, a debugger pause. The user gets no signal. This is accepted as a heuristic. Optionally show "N min not counted (device asleep?)".
6. **First visit briefly shows `00:00:00`.** After hydration, `seconds` is 0 for one commit before the seeding effect writes 12h, and `document.title` briefly reads `00:00:00 | Study With Me`. This is cosmetic. Fix: use `stored ?? getInitialSeconds()` for display when the key is missing.
7. **Space hijacks native button activation everywhere outside popovers.** `useSpaceToggle.ts:34-42`. This is by design for "click then Space". The cost: a keyboard user on "Reset" or on the type dropdown trigger gets a start/pause instead (Enter still works). Acceptable; note it as a trade-off.
8. **The chart target line uses the current target, not each week's target.** `WeeklyStudyChart.tsx:97-110` uses `weeklyHours`, while the cards and table use `targets[weekStart]`. Past weeks with a different target look inconsistent. Also, weeks logged before the feature existed fall back to the current target (`StudyDashboard.tsx:75-76`), which follows the spec.
9. **Average per week includes the current partial week.** `StudyDashboard.tsx:100-105`. This matches the spec wording but understates the average early in the week.
10. **Latent `useLocalStorage` hazard.** `useLocalStorage.ts` (`useMemo([key, raw, initialValue])`). An inline object or array passed as `initialValue` creates a new memo every render, so `parseRaw` returns a new object each time. That would re-run effects keyed on `value`, for example a `setValue` sync loop. No current caller passes `initialValue`. Document it, or keep `initialValue` out of the memo deps through a ref.
11. **Hooks are untested.** The exactly-once top-up ordering, the `balanceChanged` logic, `useLocalStorage` sync, and the Space filters have no tests. Only pure functions are covered, though those tests are real and assert behavior.
12. **Dependency cleanup.** `@eslint/eslintrc` is now unused (eslint.config.mjs no longer imports it). `react-is` is pinned to `19.1.0` and must be bumped together with `react`.

## Verified OK (relevant to the requested checks)

- **(a) Requested behaviors:**
  - Item 1 works: the first run records the week without adding time, missed weeks get one quota each, a backwards clock is a no-op, and overtime displays as `+HH:MM:SS` with the Overtime label and the title updated.
  - Item 2 works: deltas come from `Date.now()`, a gap over 2 min is dropped, `selectedId` is read when each tick fires, and the remaining milliseconds carry over to the next tick.
  - Items 3 to 8 are implemented as described, with the exceptions in Important #1 and #3.
- **(b) Existing flows:**
  - The background image flow is unchanged.
  - Reset/Save use `settingsToSeconds` as before.
  - The title effect keeps the same format, and the `console.log` was removed.
  - The 12h default is kept through `readTimeLeft`.
  - A stored `timeLeft` is never overwritten by the seeding effect (the guard is `typeof !== "number"`).
- **(c) Contracts:** the `studyWithMe` shape only gains an optional `weeklyHours`, `timeLeft` is still a number of seconds, and the `useLocalStorage` return shape `{value,getItem,setItem,isInitialized}` and signature are unchanged. `useCountdown`'s API changed, but its only caller was updated.
- **(d) Correctness risks:**
  - StrictMode, reloads, and `visibilitychange` cannot cause a double top-up in the same tab, because each write is synchronous and the next check reads it.
  - ISO week math is correct across DST and the year boundary.
  - SSR and hydration use server snapshots (`null`/`false`/`0`), so there is no mismatch.
  - Lint is clean under the Next 16 React Compiler rules.
  - The recharts CSS variable keys are type ids (`general`, `t-<base36>`), which are valid custom property names.
  - React 19.1's `useId` form (`«r0»`) is a valid CSS identifier in the unquoted `[data-chart=…]` selector. I checked this by reading the code, not in a browser.
- **(e) Lint and types:** `yarn lint` and `tsc` are clean, and tests pass in multiple timezones.

## Recommended actions (in order)

1. Remove `!previous ||` in `useStudyWithMe.ts:73` and add a unit test (Important #1).
2. Add `type="button"` to Cancel in `ActionPopover.tsx` (Important #3).
3. Make one tab own top-ups with Web Locks, or downgrade the plan's "multi-tab-safe" claim (Important #2). Write the marker before the balance (Minor #2).
4. Fix the "Current balance" label (Minor #1).
5. Do a manual browser pass: Cancel behavior, chart colors in light and dark, and Space with focus on each control.
6. Run `yarn build` outside the hook-restricted shell.

## Plan follow-ups (do not edit the plan; for the lead)

- All acceptance criteria are met in code except "exactly once … multi-tab-safe" (holds only for tabs that run one after another) and "Saving settings no longer resets the balance unless hours/minutes changed" (fails on the first Save).
- `yarn build` is still unverified.
- The plan's phase-01 risk table overstates the two-tab mitigation.

## Unresolved questions

- Should the "Back to timer" link stay, given that it creates a second timer tab?
- Should non-owner tabs show "Timer open in another tab" instead of running? That would also close the accepted double-count risk.

Status: DONE_WITH_CONCERNS
Summary: All 8 behaviors are implemented, lint, typecheck and tests pass, and there are no critical issues. Two items need fixing before shipping: the first settings Save still wipes the bank (`!previous` in `useStudyWithMe.ts:73`), and Cancel submits the form (pre-existing). The weekly top-up is not safe when two timer tabs run at the same moment.
Concerns/Blockers: `yarn build` not run (hook-blocked); the Cancel-submit finding should be confirmed with one browser click.
