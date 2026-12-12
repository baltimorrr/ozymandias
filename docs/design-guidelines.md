# Design Guidelines — Study With Me: Frosted Glass

Source of truth for the `/study-with-me` UI. Class tokens live in
`src/sections/study-with-me/glass.ts`; compose them with `cn()` instead of
writing ad-hoc glass classes.

## Principles

- **One focal point.** The timer is the page. Everything else is quieter.
- **Chrome recedes.** Controls are translucent, borderless where possible, and
  fade away in focus mode.
- **Calm over clever.** Opacity and colour changes only; no bouncing, sliding
  or decorative motion.

## Surfaces

| Layer | Treatment |
|---|---|
| Photo | Full-bleed background image on a `bg-neutral-950` root (shown while the image loads). |
| Scrim | `bg-black/45` plus a radial vignette `transparent 35% → rgba(0,0,0,0.45)`. Keeps white text ≥ 4.5:1 on bright photos. |
| Chrome | Light glass (`glass.pill`) or bare icon buttons (`glass.iconButton`) directly on the scrim. |
| Overlays | Dark glass (`glass.overlayPanel`) for popovers and dialogs. Carries the `dark` class so shadcn tokens inside switch to dark (portals render outside the page root). |

## Tokens (`glass.ts`)

| Token | Use | Classes (summary) |
|---|---|---|
| `pill` | Type selector, play/pause circle | `rounded-full border-white/15 bg-white/10 backdrop-blur-xl`, hover `bg-white/15` |
| `overlayPanel` | Popovers, stats dialog | `dark rounded-2xl border-white/10 bg-neutral-950/70 backdrop-blur-2xl`, soft shadow |
| `iconButton` | Icon-only actions (stats, settings) | `size-10` round hit area, `text-white/85`, hover `bg-white/10` |
| `ghostButton` | Quiet text actions (timer modes, Reset, Save) | `rounded-full px-4 py-2 text-sm text-white/85`, hover `bg-white/10` |
| `caption` | Small labels under the timer, panel eyebrows | `text-xs font-medium uppercase tracking-[0.2em] text-white/80` |
| `focusRing` | Every interactive element | `outline-none focus-visible:ring-2 focus-visible:ring-white/70` |

Inside overlays, form fields use `border-white/10 bg-white/5` with
`focus-visible:border-white/30`; field labels use `text-xs text-white/60`;
dividers use `border-white/10`.

## Typography

- Poppins everywhere (loaded in `src/app/layout.tsx`); no second font.
- Timer: `font-extralight` (200), `text-[clamp(3.25rem,14vw,11rem)]`,
  `leading-none tracking-tight`. Each character sits in a fixed-width cell
  (digits `0.62em`, colon `0.32em`) so proportional digits never shift; an
  `sr-only` copy carries the readable value.
- Captions: uppercase, `0.2em` tracking, `text-xs`.
- Dialog title: `text-xl font-light`.

## Colour

- White with alpha on dark: `100%` primary text, `85%` controls, `80%`
  captions, `70%` hints, `60%` labels inside overlays only (on the opaque
  dark panel).
- Amber (`text-amber-200`) is reserved for the **Overtime** caption.
- Errors inside overlays: `text-red-300`.
- Charts use `--chart-1…5` (dark values via the overlay's `dark` scope) plus
  the extra palette in `dashboard/typePalette.ts`.
- Activity heatmap: one hue, `--chart-2` (green in the dark scope) at 30 / 55 /
  80 / 100% opacity for the four levels; empty days `bg-white/[0.06]`.

## Components

| Component | Rules |
|---|---|
| Top bar | Absolute, `p-4 md:p-6`, type pill left, icon buttons right, `z-20` above the centred content. |
| Type pill | `glass.pill`, `h-10 px-4`, tag icon + name (truncated, `max-w-[55vw]`) + chevron. |
| Icon button | `glass.iconButton`, `size-5` icon, `aria-label` + `title`. |
| Primary circle | Play/pause: `glass.pill` at `size-16`, `size-6` icon; `aria-label` is `Start` / `Pause`. |
| Ghost text button | `glass.ghostButton`; never bordered or filled at rest. |
| Overlay panel | `glass.overlayPanel`; popovers `p-2`/`p-4`, dialog `p-6 md:p-8`; start with a `caption` eyebrow. Destructive per-row actions (archive) appear on hover/focus and are always visible on touch (`@media (hover:none)`). |
| Progress line | `caption` under the timer: "3h 30m of 20h this week" (or "3h 30m this week" with no target). |

## Motion

- Opacity and colour transitions only, 150–500 ms.
- **Focus mode:** while the timer runs and there is no pointer, key, touch,
  wheel or focus activity for 3 s, the top bar, mode row, controls and hint
  fade (`transition-opacity duration-500`) to `opacity-0 pointer-events-none`
  and the cursor hides. Any activity restores them. They never fade while a
  popover or dialog is open. The timer and captions never fade.
- Always pair transitions with `motion-reduce:transition-none`.

## Accessibility

- Text contrast ≥ 4.5:1 measured against the real photo behind it (raise the
  scrim rather than the text weight if a new photo fails).
- Hit areas ≥ 40 px (`size-10`) for icon controls.
- Visible focus ring on every control (`glass.focusRing`).
- Icon-only controls carry `aria-label`. Stable names: `Start` / `Pause`,
  `Weekly stats`, `Settings`, `Learning type: <name>`, `Archive <name>`.
- Space toggles the timer except inside inputs, popovers and dialogs.

## Do / Don't

| Do | Don't |
|---|---|
| Reuse `glass.*` tokens | Add new white or light shadcn panels over the photo |
| Keep one primary action (the circle) | Add extra filled or bordered buttons to the timer page |
| Put new overlays in `glass.overlayPanel` | Hard-code `text-black` or light-theme colours inside overlays |
| Check contrast on a screenshot | Use colour other than amber to signal timer state |
| Keep motion to opacity/colour | Animate layout, scale or position |
