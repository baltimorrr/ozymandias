---
phase: 2
title: Overlays settings types and stats in glass
status: completed
priority: P2
effort: 2h
dependencies:
  - 1
---

# Phase 2: Overlays settings types and stats in glass

## Overview

Replace the default white popovers and dialog with the dark-glass `glass.overlayPanel`, so the settings form, type list and stats dashboard read as part of the same calm surface. Put the `dark` class on each panel so shadcn tokens (inputs, cards, chart palette, tooltip) switch to their dark values inside it.

## Requirements

- Functional: no behavior change. Form fields, type add/select/archive and dashboard content stay the same.
- Non-functional: legible text in panels (≥ 4.5:1), visible focus rings, panels fit 375px (`w-[calc(100vw-2rem)]` max), no white flashes.

## Architecture

### Why `dark` on the panel, not on `<html>`

Popover and dialog content render in a portal under `<body>`, outside the page tree, so a page-level `.dark` wouldn't reach them. The theme in `globals.css` defines dark tokens on `.dark` and the variant `&:is(.dark *)`. Putting `dark` on the panel element itself scopes both the tokens and the `dark:` utilities to that subtree, and the home page is unaffected. `glass.overlayPanel` already includes `dark`.

### Settings popover (`ActionPopover.tsx`)

- `PopoverContent className={cn(glass.overlayPanel, "w-80 max-w-[calc(100vw-2rem)] p-4")}` (tailwind-merge overrides `bg-popover`, `rounded-md`, `shadow-md`).
- Header: `<p className={glass.caption}>Settings</p>`.
- Three labelled groups, each a label (`text-xs text-white/60`) above its input(s):
  - Background image
  - Starting balance (h / m) (Reset restores it)
  - Study hours per week
- Inputs: the shadcn `Input` gets dark styles automatically. Add `bg-white/5 border-white/10 focus-visible:border-white/30` for glass.
- Footer: `Save` = `Button` default variant (light in dark scope) and `Cancel` = `variant="ghost"`. **Remove the hard-coded `text-black`**: it becomes invisible on dark glass. Keep `type="button"` on Cancel.

### Type dropdown (`StudyTypeSelect.tsx`)

- `PopoverContent className={cn(glass.overlayPanel, "w-72 p-2")}`.
- Rows: the select button is ghost and full-width with a check on the selected row. The archive `X` is `opacity-0 group-hover:opacity-100 focus-visible:opacity-100`, plus `[@media(hover:none)]:opacity-100` so touch devices still see it. The row is a `group`.
- Add form: glass input + small light `Add` button; error text `text-red-300`.

### Stats modal (`StudyStatsDialog.tsx`, `dashboard/*`)

- `DialogContent className={cn(glass.overlayPanel, "max-h-[90vh] overflow-y-auto p-6 sm:max-w-5xl md:p-8")}`.
- The built-in close button already inherits dark tokens.
- `StatCard`: `rounded-xl border-white/10 bg-white/5 shadow-none` (override `Card` defaults).
- Section frames: `border-white/10`. Table header `bg-white/5`, row borders `border-white/10`, chips `border-white/10 bg-white/5`.
- Chart: no code change needed. `ChartStyle` emits `.dark [data-chart=…]` rules, so `--chart-1..5` resolve to the dark palette. Grid lines, tooltip (`bg-background`) and `ReferenceLine` (`var(--foreground)`) follow the dark tokens.
- Leave `src/components/ui/dialog.tsx` unchanged (default `bg-black/50` overlay is fine on top of the scrim).

## Related Code Files

- Modify: `src/sections/study-with-me/ActionPopover.tsx`, `src/sections/study-with-me/StudyTypeSelect.tsx`, `src/sections/study-with-me/StudyStatsDialog.tsx`, `src/sections/study-with-me/dashboard/StudyDashboard.tsx`, `src/sections/study-with-me/dashboard/WeeklyStudyTable.tsx`
- Unchanged: `src/components/ui/*` (style via className only, so shadcn primitives stay stock)

## Implementation Steps

1. Settings popover restyle + labels; remove `text-black`.
2. Type dropdown panel + hover-reveal archive buttons.
3. Stats dialog panel; StatCard, section and table glass overrides.
4. Screenshots of each open overlay at 1280 and 375. Check the dark chart palette colours stay distinct and the legend/tooltip are readable.
5. `yarn lint`, `npx tsc --noEmit`, `yarn test`.

## Success Criteria

- [ ] No white panel anywhere in study-with-me; all three overlays use `glass.overlayPanel`.
- [ ] Inputs, labels, buttons, errors, table and chart text are readable (≥ 4.5:1) on the dark glass.
- [ ] Archive `X` appears on hover/focus with a mouse and is always visible on touch (emulate `hover: none`).
- [ ] Chart bars use the dark palette, distinct per type; the target line is visible.
- [ ] Settings Save/Cancel, type add/archive and stats content behave as before.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| `dark` on panel misses portal-nested children (tooltip) | Recharts tooltip renders inside the chart container (inside the panel), so it inherits. Verify on screenshot |
| tailwind-merge fails to override a shadcn default | Check computed bg in DevTools; add an explicit utility if needed |
| Glass panel over bright photo is too transparent | `bg-neutral-950/70` + `backdrop-blur-2xl`; raise to `/80` if contrast fails |
