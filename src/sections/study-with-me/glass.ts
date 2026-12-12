/**
 * Frosted-glass class tokens for Study With Me (see docs/design-guidelines.md).
 * Compose with cn(); avoid ad-hoc glass classes elsewhere so the look stays here.
 */
export const glass = {
  /** Chrome on the photo: top-bar pill, play button. */
  pill: "rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition-colors hover:bg-white/15",
  /** Dark-tinted glass for popovers/dialogs; `dark` switches shadcn tokens inside. */
  overlayPanel:
    "dark rounded-2xl border border-white/10 bg-neutral-950/70 text-white shadow-[0_16px_48px_rgba(0,0,0,0.45)] backdrop-blur-2xl",
  /** 40px round hit area for icon-only controls. */
  iconButton:
    "grid size-10 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white",
  /** Quiet text actions (Reset, Save, timer modes). */
  ghostButton:
    "rounded-full px-4 py-2 text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-white",
  caption: "text-xs font-medium uppercase tracking-[0.2em] text-white/80",
  focusRing: "outline-none focus-visible:ring-2 focus-visible:ring-white/70",
} as const;
