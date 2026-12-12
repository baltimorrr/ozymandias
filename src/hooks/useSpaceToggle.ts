"use client";
import { useEffect, useRef } from "react";

// Space keeps its normal meaning while typing or inside popovers/dialogs.
const IGNORED_TARGETS =
  "input, textarea, select, [contenteditable=''], [contenteditable='true'], [data-slot='popover-content'], [role='dialog']";

const isSpace = (event: KeyboardEvent) =>
  event.code === "Space" || event.key === " ";

const isIgnored = (event: KeyboardEvent) =>
  event.isComposing ||
  event.ctrlKey ||
  event.altKey ||
  event.metaKey ||
  (event.target instanceof HTMLElement &&
    (event.target.isContentEditable ||
      event.target.closest(IGNORED_TARGETS) !== null));

/**
 * Calls `onToggle` when Space is pressed anywhere on the page. Prevents the
 * page scroll and the native press of a focused button, so "click Start, then
 * press Space" toggles once instead of twice.
 */
export const useSpaceToggle = (onToggle: () => void, enabled = true) => {
  const onToggleRef = useRef(onToggle);
  useEffect(() => {
    onToggleRef.current = onToggle;
  });

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSpace(event) || isIgnored(event)) return;
      event.preventDefault();
      if (!event.repeat) onToggleRef.current();
    };
    // Firefox presses a focused button on keyup.
    const onKeyUp = (event: KeyboardEvent) => {
      if (isSpace(event) && !isIgnored(event)) event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [enabled]);
};
