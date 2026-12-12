# Study With Me: browser verification report

Date: 2026-12-12 (Sat), TZ Asia/Bangkok. Chrome 141 (`/usr/bin/google-chrome`) driven by playwright-core 1.52, headless. Each scenario ran in a fresh browser context (own localStorage).

**Server deviation:** port 3130 was not started. `next dev` in this directory refuses a second instance (dir lock). Another `next dev` (PID 249668, port 3000, same project dir) is already running and was not touched. All scenarios ran against `http://localhost:3000` (same source, read-only). My first 3130 server was killed by SIGTERM when the shell call ended. No project files under `src/` or config were modified.

**Unit sanity:** `yarn test` 4 files, 40/40 passed (1.5s). Lint not re-run.

## Scenario results

| # | Scenario | Result | Evidence |
|---|----------|--------|----------|
| S1 | Fresh storage: 12:00:00, General dropdown, hint, top-up created | PASS | h1=`12:00:00`; trigger `Learning type: General`; hint present; `studyWeeklyTopUp={"lastWeekStart":"2026-12-07","targets":{"2026-12-07":0}}` |
| S2a | 120h + weekly 20h, lastWeekStart 11-30 → +1 week once | PASS | h1 `140:00:00` on load, reload1, reload2; `timeLeft=504000`; targets `{"2026-12-07":20}` |
| S2b | lastWeekStart 11-16 → +3 weeks (60h) once | PASS | h1 `180:00:00` on load, reload1, reload2; `timeLeft=648000`; targets 11-23, 11-30, 12-07 = 20 each |
| S3a | Space starts, Space pauses | PASS | `Pause`, 11:59:59→11:59:57; 2nd Space → `Start`, clock frozen (11:59:57 both reads) |
| S3b | Mouse Start then Space = one toggle (paused) | PASS | after click `Pause`; after Space `Start`; clock frozen |
| S3c | Held Space (4 repeat downs) = one toggle | PASS | Start→Pause after hold |
| S3d | Space in add-type input types a space, no toggle | PASS | input `ab cd`; button Start before and after |
| S3e | Space in settings popover input types a space, no toggle | PASS | input `x y`; button Start before and after |
| S4a | General run ~5s logs to `general` | PASS | `studyLog["2026-12-12"].general=5` |
| S4b | Add "Programming" becomes selected | PASS | trigger `Learning type: Programming`; `selectedId` = new `t-…` id |
| S4c | Run logged under Programming id | PASS | `studyLog[2026-12-12][t-mxk8gcysjcxc]=5`; general stays 5 |
| S4d | "programming" → Already exists | PASS | alert text `Already exists` |
| S4e | Archive Programming → falls back to General | PASS | trigger `Learning type: General`; archived=true; selectedId=general |
| S4f | Re-add restores same id | PASS | single entry, same id, not archived, selected |
| S5 | Overtime: timeLeft=3, run ~5s | PASS | h1 `+00:00:02`; "Overtime" label count 1; title `+00:00:02 \| Study With Me`; timeLeft=-2 |
| S6a | Background-only save keeps timeLeft | PASS | 432000 → 432000; bg URL saved |
| S6b | Hours change resets timeLeft | PASS | timeLeft 18000; h1 `05:00:00` |
| S6c | Weekly hours field present and persisted | PASS | field 20 → 25 after reload; targets `{"2026-12-07":25}`; timeLeft unchanged |
| S7a | Chart icon link target=_blank | PASS | `target="_blank"` |
| S7b | Empty storage → empty-state message | PASS | "No study time logged yet" shown |
| S7c | 4 stat cards, 12-week chart, legend names, dashed target, table newest-first | PASS | Cards: This week `7h 30m` (38% of 20h), Last week `10h` (50%), Average `7h 50m`, Balance `12:00:00`. Chart: 12 week columns (Sep 21 to Dec 7), legend `中文 learning` and `Programming` (names, not ids), dashed `Target 20h`. Table rows Dec 7, Nov 30, Nov 23 in that order. Screenshot: `/tmp/claude-1000/s/265938562739/scratchpad/tester/s7-dashboard-1280.png`. My first DOM check failed on a wrong legend selector and bar count (5 non-zero rects); the visual check confirms it. |
| S7d | 375px: no horizontal page scroll | PASS | scrollWidth 375 = clientWidth 375. Table is in its own `overflow-x-auto` wrapper (inner width 640 vs 341), so "Progress" and "By type" are clipped with no scroll cue. See concerns. |
| S8 | Live "This week" update via storage event, no reload | PASS | dashboard `1h 59m` → `2h` after ~65s timer run in a second tab |

Summary: 20 checks PASS, 0 FAIL, 0 NOT RUN (S7c PASS after correcting my own checker).

## Console

Errors/warnings captured on all pages in all scenarios (including dev-mode hydration warnings): **none** (`[]`). Screenshots: `/tmp/claude-1000/s/265938562739/scratchpad/tester/`.

## Concerns (not test failures)

1. **Average label mismatch.** "Average / week" detail says "Last 12 weeks", but the average only covers weeks from the first active week in the window (here 3 weeks: 23.5h / 3 = 7h 50m, confirmed). Either relabel or average over all 12 weeks.
2. **Dashboard does not apply weekly top-up.** `useWeeklyTopUp` runs only on the timer page (`useStudyWithMe`). If the user opens only the dashboard after a Monday, the Balance card shows the stale bank. Code-read only; not browser-verified.
3. **Timer "Save" duplicates "Reset".** Both call `resetBalance` and wipe accumulated top-ups. Known and documented in `plan.md` line 68. Browser-verified behavior matches the plan.
4. **375px table clipping.** Columns are hidden in an inner scroll with no visual affordance. Acceptable per the spec, but a user may miss "Progress" and "By type".
5. **Port 3130 not used.** A stray `next dev` on port 3000 holds the directory lock. Tests passed against it. Re-run on 3130 once that process is gone if exact-port evidence is needed.

## Recommendations

- Add a unit test for "archive, then re-add" through `studyTypes` (already covered in `studyTypes.test.ts`, so confirm coverage) and for `aggregateWeeks` average logic.
- Move the top-up hook to the layout or dashboard so Balance is always current.
- Consider a visible scroll cue or a stacked layout for the table below 640px.

## Unresolved questions

- Is PID 249668 (port 3000) your dev server? Should I run the verification again on port 3130 after it stops?
- Should "Average / week" cover 12 weeks (including empty weeks) or only active weeks?
- Is the top-up expected to run from the dashboard too (concern 2)?

Status: DONE_WITH_CONCERNS
Summary: All 8 scenarios pass in headless Chrome (20 checks, 0 failures, no console errors), run against the port 3000 server because port 3130 could not start. Concerns: stale dashboard balance without the timer page, a misleading average label, and clipped table columns at 375px.
