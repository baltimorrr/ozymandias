"use client";
import { useEffect, useState } from "react";

const ACTIVITY_EVENTS = [
  "pointermove",
  "pointerdown",
  "keydown",
  "touchstart",
  "wheel",
  "focusin",
] as const;

// While a popover or dialog is open the user is reading it: stay "active".
const OPEN_OVERLAY = "[data-slot='popover-content'], [role='dialog']";

/** True after `timeoutMs` without user activity, and only while `enabled`. */
export const useIdle = (timeoutMs: number, enabled: boolean) => {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.querySelector(OPEN_OVERLAY)) schedule();
        else setIdle(true);
      }, timeoutMs);
    };
    const onActivity = () => {
      setIdle(false);
      schedule();
    };

    ACTIVITY_EVENTS.forEach((type) =>
      window.addEventListener(type, onActivity, { passive: true }),
    );
    schedule();

    return () => {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((type) =>
        window.removeEventListener(type, onActivity),
      );
      // Start the next enabled period visible.
      setIdle(false);
    };
  }, [enabled, timeoutMs]);

  return enabled && idle;
};
