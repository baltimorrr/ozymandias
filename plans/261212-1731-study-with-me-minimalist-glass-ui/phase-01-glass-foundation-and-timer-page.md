---
phase: 1
title: Glass foundation and timer page
status: completed
priority: P1
effort: 2-3h
dependencies: []
---

# Phase 1: Glass foundation and timer page

## Overview

Add the shared glass style tokens and the design-guidelines doc, then rebuild the timer page layout: scrim over the photo, a glass top bar, an extra-light fixed-width timer, and one circular play/pause control with quiet secondary actions.

## Target layout

```
┌────────────────────────────────────────────────────┐
│ ( Tag  Programming  v )                  (chart) (settings) │  top bar: glass pill left, 40px icon buttons right
│                                                    │
│           Pomodoro   Short Break   Long Break      │  quiet ghost text, no borders
│                                                    │
│                    12:00:00                        │  Poppins 200, clamp(4.5rem,15vw,11rem), fixed-width digits
│                    OVERTIME                        │  caption, amber accent, only when negative
│                                                    │
│             Reset     ( > )     Save               │  ghost text · 64px glass circle · ghost text
│            Press [Space] to start / pause          │  text-xs white/70, glass kbd
└────────────────────────────────────────────────────┘
```

## Requirements

- Functional: same controls and behavior as today; "Promodoro" → "Pomodoro"; the settings trigger becomes a real `<button aria-label="Settings">`, replacing the bare svg.
- Non-functional:
  - Contrast ≥ 4.5:1 for text on the default bright photo.
  - Icon hit areas ≥ 40px, with visible `focus-visible` rings.
  - No horizontal overflow at 375px.
  - Timer digits never shift.

## Architecture

### `src/sections/study-with-me/glass.ts`: single source of class tokens

```ts
export const glass = {
  /** Chrome on the photo: top-bar pill, play button. */
  pill: "rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition-colors hover:bg-white/15",
  /** Dark-tinted glass for popovers/dialogs; `dark` switches shadcn tokens inside. */
  overlayPanel: "dark rounded-2xl border border-white/10 bg-neutral-950/70 text-white shadow-[0_16px_48px_rgba(0,0,0,0.45)] backdrop-blur-2xl",
  iconButton: "grid size-10 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white",
  ghostButton: "rounded-full px-4 py-2 text-sm text-white/75 transition-colors hover:bg-white/10 hover:text-white",
  caption: "text-xs font-medium uppercase tracking-[0.2em] text-white/75",
  focusRing: "outline-none focus-visible:ring-2 focus-visible:ring-white/70",
} as const;
```

Components compose these with `cn()`. No other ad-hoc glass classes, so the look stays in one file.

### Page structure (`StudyWithMeContainer.tsx`)

- Root: `relative h-dvh w-full overflow-hidden bg-neutral-950 bg-cover bg-center` plus the photo (keeps the `backgroundImage` inline style). The `bg-neutral-950` fallback avoids a white flash.
- Scrim: `<div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35" />`.
- Vignette: `bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.45))]`. Tune the alpha on a screenshot until contrast passes.
- Top bar: `absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 md:p-6`.
  - Left: `StudyTypeSelect`. Phase 1 restyles its trigger only: `glass.pill`, `h-10 px-4`, `max-w-[55vw]` with truncation.
  - Right: `StudyStatsDialog` trigger (`glass.iconButton`, `ChartColumnIcon size-5`) and the `ActionPopover` trigger (`<button type="button" aria-label="Settings">` with `Settings2Icon size-5`).
- Center: `relative z-10 flex h-full flex-col items-center justify-center gap-6 px-4` containing `<Timer />`.
- Loading state: centered `Spinner className="size-8 text-white/70"` on the same dark root.

### Timer (`Timer.tsx`)

- Break row: three `<button type="button">` with `glass.ghostButton` (no borders, so they read as quiet options). Keep their current no-op behavior.
- Display:
  ```tsx
  <h1 className="font-extralight leading-none tracking-tight text-white text-[clamp(4.5rem,15vw,11rem)] drop-shadow-[0_2px_24px_rgba(0,0,0,0.25)]">
    <span className="sr-only">{display}</span>
    <span aria-hidden className="inline-flex">
      {[...display].map((char, i) => (
        <span key={i} className={cn("inline-block text-center", char === ":" ? "w-[0.32em]" : "w-[0.62em]")}>{char}</span>
      ))}
    </span>
  </h1>
  ```
  Fixed-width cells guarantee no jitter without depending on Poppins' `tnum` support. Tune `0.62em` / `0.32em` visually at weight 200.
- Overtime: `<p className={cn(glass.caption, "text-amber-200")}>Overtime</p>`. This is the only accent colour on the page.
- Controls row, `flex items-center gap-4`:
  - `Reset` (`glass.ghostButton`).
  - Primary `<button aria-label={isRunning ? "Pause" : "Start"} className={cn(glass.pill, glass.focusRing, "grid size-16 place-items-center")}>` with `PlayIcon`/`PauseIcon` `size-6` (Play nudged `translate-x-0.5` for optical centering).
  - `Save` (`glass.ghostButton`).
  - The accessible names `Start`/`Pause` stay.
- Hint: `text-xs text-white/70`; kbd `rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px]`.

### `docs/design-guidelines.md` (new)

Write it as **Study With Me: Frosted Glass**. Sections:
- Principles: one focal point (the timer); chrome recedes; calm over clever.
- Surfaces: photo + scrim, glass chrome, dark-glass overlays.
- Tokens: the table from `glass.ts`.
- Typography: Poppins; timer 200 weight, fixed-width cells; captions uppercase 0.2em tracking.
- Colour: white alphas; amber only for overtime; charts use `--chart-*` in dark scope.
- Components: pill, icon button, primary circle, ghost text button, overlay panel.
- Motion: opacity/colour only, 150–500ms, `motion-reduce:transition-none`.
- Accessibility: 4.5:1, 40px targets, focus ring, aria-labels.
- Do / don't.

Keep it ≤ 120 lines and accurate to what ships.

## Related Code Files

- Create: `src/sections/study-with-me/glass.ts`, `docs/design-guidelines.md`
- Modify: `src/sections/study-with-me/StudyWithMeContainer.tsx`, `src/sections/study-with-me/Timer.tsx`, `src/sections/study-with-me/StudyStatsDialog.tsx` (trigger only), `src/sections/study-with-me/StudyTypeSelect.tsx` (trigger only)

## Implementation Steps

1. Create `glass.ts`.
2. Restructure the container: dark root, scrim + vignette, top bar, centered content. Replace the svg settings trigger with a labelled button.
3. Restyle the triggers of `StudyStatsDialog` and `StudyTypeSelect`. Keep `aria-label="Weekly stats"` and `aria-label="Learning type: {name}"`.
4. Rebuild `Timer.tsx` (break row, fixed-width display, overtime caption, controls, hint). Fix the typo.
5. Screenshot at 1280×800 and 375×800 on the default photo. Sample contrast behind the timer and captions, and raise the scrim/vignette alpha until ≥ 4.5:1.
6. Write `docs/design-guidelines.md` from the final values.
7. `yarn lint`, `npx tsc --noEmit`, `yarn test`.

## Success Criteria

- [ ] Page matches the target layout at 1280 and 375 widths; no overflow.
- [ ] Digits stay put while counting (compare the bounding box of the first digit across 3 seconds).
- [ ] Contrast ≥ 4.5:1 for timer, captions and hint on the default photo.
- [ ] Tab order: type pill → stats → settings → break buttons → Reset → play → Save, each with a visible ring.
- [ ] Space toggle, Reset/Save and overtime behave exactly as before.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| User photos vary (very bright/busy) | Scrim + vignette sized for the brightest default; text-shadow on the timer |
| `backdrop-blur` cost on low-end GPUs | Only on small chrome elements + overlays; no blur on the full-screen layer |
| Fixed cell widths look uneven | Tune em widths visually; colon narrower; keep `tracking-tight` |
| Tester selectors rely on names | Keep accessible names and `data-slot` attributes unchanged |
