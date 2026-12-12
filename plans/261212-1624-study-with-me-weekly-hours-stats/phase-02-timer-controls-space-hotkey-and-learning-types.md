---
phase: 2
title: Timer controls space hotkey and learning types
status: completed
priority: P2
effort: 2-3h
dependencies:
  - 1
---

# Phase 2: Timer controls space hotkey and learning types

> **As built (user change 2026-12-12):** `StudyTypeSelect` sits at the **top-left** of the timer page (rendered by `StudyWithMeContainer`), not above the time display. Space is also ignored while the stats modal is open (`[role='dialog']`).

## Overview

Space toggles start/pause (the button stays). A learning-type dropdown lets the user select, add, and archive types. Phase 1 already logs each tick under `readSelectedTypeId()`, which is read fresh from storage, so this phase only writes `studyTypes`. The logging path needs no rewiring.

## Requirements

- Functional
  - Space toggles start/pause anywhere on the page, except while typing (input/textarea/select/contenteditable/IME composition) or when focus is inside a popover/dialog.
  - Holding Space does not auto-repeat toggles. Modifier combos (Ctrl/Alt/Meta+Space) are ignored.
  - Clicking Start with the mouse and then pressing Space toggles **once**: the focused button must not also be activated natively.
  - A hint under the controls reads: Press `Space` to start / pause.
  - Dropdown: current type on the trigger; list of active types (click selects, check on current); archive (×) per row, disabled when only 1 active type remains; an inline input to add.
  - Add: trim and collapse whitespace, 1–40 chars, case-insensitive unique among active types. A name matching an archived type un-archives it. A new or restored type becomes selected.
  - Archiving the selected type selects the first remaining active type.
  - Switching type while the timer runs is allowed; later seconds go to the new type.
- Non-functional: keyboard accessible (Tab/Enter within the popover); lint-clean.

## Architecture

### `src/hooks/useSpaceToggle.ts` (generic)

```ts
const IGNORE = "input, textarea, select, [contenteditable=''], [contenteditable='true'], [data-slot='popover-content'], [role='dialog']";
const isSpace = (e: KeyboardEvent) => e.code === "Space" || e.key === " ";
const ignored = (e: KeyboardEvent) =>
  e.isComposing || e.ctrlKey || e.altKey || e.metaKey ||
  (e.target instanceof HTMLElement && (e.target.isContentEditable || !!e.target.closest(IGNORE)));

export const useSpaceToggle = (onToggle: () => void, enabled = true) => {
  const ref = useRef(onToggle);
  useEffect(() => { ref.current = onToggle; });
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      if (!isSpace(e) || ignored(e)) return;
      e.preventDefault();             // no page scroll, no native button press
      if (!e.repeat) ref.current();
    };
    const up = (e: KeyboardEvent) => { if (isSpace(e) && !ignored(e)) e.preventDefault(); }; // Firefox activates buttons on keyup
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [enabled]);
};
```

Popover content renders in a portal, but `closest()` still works because the event target is the real DOM node inside `[data-slot="popover-content"]`.

### `src/sections/study-with-me/lib/studyTypes.ts` (pure, unit-tested)

```ts
normalizeTypesState(raw?: StudyTypesState): StudyTypesState   // default [General]; repair selectedId if missing/archived
addStudyType(state, rawName, makeId): { state } | { error: "empty" | "too-long" | "duplicate" }
archiveStudyType(state, id): StudyTypesState                  // no-op if it is the last active type
selectStudyType(state, id): StudyTypesState                   // ignore unknown/archived ids
```

`makeId = () => \`t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}\`` is called inside the event handler, never during render (purity rule). Don't use `crypto.randomUUID()`: it is undefined on plain-http LAN dev URLs.

### `src/sections/study-with-me/hooks/useStudyTypes.ts`

`useLocalStorage<StudyTypesState>(KEYS.types)`, then `normalizeTypesState`, which exposes `activeTypes`, `selectedType`, `select`, `add` (returns error code for UI), `archive`. Because phase 1's store is shared, any number of readers stay in sync.

### `src/sections/study-with-me/StudyTypeSelect.tsx`

Built on the existing `Popover` (no new dependency):

- Trigger: `<Button variant="outline">` + `TagIcon` + name + `ChevronDownIcon`.
- Content:
  - A list of rows: a select button with `aria-pressed` and `CheckIcon` on the current type, plus a ghost icon button with `XIcon` and `aria-label="Archive {name}"`.
  - Separator.
  - `<form>` with `Input maxLength={40} placeholder="Add type, e.g. Programming"` + `Button type="submit"`, plus an error line (`Name required` / `Max 40 characters` / `Already exists`).
- Closing behavior: selecting closes the popover; adding keeps it open and clears the input.

## Related Code Files

- Create: `src/hooks/useSpaceToggle.ts`, `src/sections/study-with-me/lib/studyTypes.ts`, `src/sections/study-with-me/lib/studyTypes.test.ts`, `src/sections/study-with-me/hooks/useStudyTypes.ts`, `src/sections/study-with-me/StudyTypeSelect.tsx`
- Modify: `src/sections/study-with-me/Timer.tsx` (dropdown above the time display, Space hint, `useSpaceToggle(countdown.toggle, isInitialized)`), `src/sections/study-with-me/index.tsx` (export if it fits the barrel's current use)

## Implementation Steps

1. `studyTypes.ts` + tests: default state; add trims/dedupes case-insensitively; add of an archived name restores it; 41 chars rejected; archive of the last active type is a no-op; archive of the selected type moves the selection; select of an archived id is ignored; normalize repairs a dangling `selectedId`.
2. `useStudyTypes.ts`.
3. `StudyTypeSelect.tsx`.
4. `useSpaceToggle.ts`.
5. Wire into `Timer.tsx`: dropdown above `<h1>`; hint `<p className="text-sm text-white/70">Press <kbd>Space</kbd> to start / pause</p>` under the buttons; call `useSpaceToggle`.
6. `yarn test`, `yarn lint`, `yarn build`.

## Success Criteria

- [ ] Space on an idle page starts; Space again pauses; the page doesn't scroll.
- [ ] Mouse-click Start, then Space → paused (not double-toggled). Test in Chrome **and** Firefox.
- [ ] Hold Space for 2s → exactly one toggle.
- [ ] Typing "learning chinese" (with spaces) in the add-type input and in the settings inputs doesn't toggle the timer; an IME (pinyin) composition doesn't toggle.
- [ ] With the settings popover open, Space doesn't toggle.
- [ ] Add "Programming", "programming" → duplicate error; archive "Programming", add "programming" → restored and selected.
- [ ] Run the timer on Programming for 30s, switch to Chinese for 30s → `studyLog[today]` shows ~30s each.
- [ ] Reload → types and selection persist.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Browsers differ on keydown vs keyup button activation | preventDefault on both; manual check in Chrome + Firefox |
| Future dialogs/menus not matched by the ignore selector | Selector includes `[role='dialog']`; extend when adding new overlays |
| Archived type names still needed by the dashboard | Archive, never delete; `types` array order is stable (used for colors in phase 3) |
