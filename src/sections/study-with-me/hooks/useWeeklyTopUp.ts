"use client";
import { useEffect } from "react";
import { readStorage, writeStorage } from "@/hooks/useLocalStorage";
import {
  STORAGE_KEYS,
  readTimeLeft,
  type StudySettings,
  type WeeklyTopUpState,
} from "../lib/studyStorage";
import { applyWeeklyTopUp } from "../lib/studyWeeks";

const CHECK_INTERVAL_MS = 60 * 1000;
const TOP_UP_LOCK = "study-weekly-top-up";

const applyPendingTopUp = () => {
  const settings = readStorage<StudySettings>(STORAGE_KEYS.settings);
  const result = applyWeeklyTopUp(
    readStorage<WeeklyTopUpState>(STORAGE_KEYS.weeklyTopUp),
    Number(settings?.weeklyHours ?? 0),
    new Date(),
  );
  if (!result.changed) return;

  // Mark the week as applied first: if storage is full, the balance is not
  // touched, rather than the quota being re-added on every check.
  if (!writeStorage(STORAGE_KEYS.weeklyTopUp, result.next)) return;
  if (result.addSeconds > 0) {
    writeStorage(STORAGE_KEYS.timeLeft, readTimeLeft() + result.addSeconds);
  }
};

/** Runs the top-up check now, every minute, and whenever the tab becomes visible. */
const startChecks = () => {
  applyPendingTopUp();
  const interval = setInterval(applyPendingTopUp, CHECK_INTERVAL_MS);
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") applyPendingTopUp();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
};

/**
 * Adds the weekly study quota to the bank once per new ISO week
 * (Monday 00:00 local). Repeated runs in one tab are idempotent because state
 * is read fresh. Across tabs, localStorage writes propagate asynchronously, so
 * a lifetime Web Lock lets only one tab apply top-ups; when it closes, the next
 * waiting tab takes over.
 */
export const useWeeklyTopUp = ({ enabled }: { enabled: boolean }) => {
  useEffect(() => {
    if (!enabled) return;
    if (!navigator.locks) return startChecks();

    const abort = new AbortController();
    let releaseLock: (() => void) | undefined;

    navigator.locks
      .request(TOP_UP_LOCK, { signal: abort.signal }, () => {
        // Granted just as we unmounted: release immediately.
        if (abort.signal.aborted) return;
        const stopChecks = startChecks();
        return new Promise<void>((resolve) => {
          releaseLock = () => {
            stopChecks();
            resolve();
          };
        });
      })
      // Rejects with AbortError when unmounted while still waiting
      .catch(() => {});

    return () => {
      abort.abort();
      releaseLock?.();
    };
  }, [enabled]);
};
