"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatSecondsToHMS } from "@/lib/formatTime";
import { readStorage, useLocalStorage, writeStorage } from "./useLocalStorage";

/**
 * Ticks further apart than this mean the device slept: that gap is not counted.
 * Hidden tabs are throttled to roughly one tick per minute, which stays below it.
 */
export const MAX_TICK_GAP_MS = 2 * 60 * 1000;

/** Converts wall-clock time since the last tick into whole seconds + leftover ms. */
export const computeElapsed = (deltaMs: number, carryMs: number) => {
  if (deltaMs <= 0 || deltaMs > MAX_TICK_GAP_MS) {
    return { seconds: 0, carryMs: 0 };
  }
  const totalMs = deltaMs + carryMs;
  return { seconds: Math.floor(totalMs / 1000), carryMs: totalMs % 1000 };
};

type UseCountdownOptions = {
  /** localStorage key holding the remaining seconds (source of truth). */
  storageKey: string;
  /** Seeds the key on first client load when it is missing. */
  getInitialSeconds: () => number;
  /** Called with whole seconds counted down, e.g. to log study time. */
  onElapsed?: (seconds: number) => void;
};

/**
 * Wall-clock countdown persisted to localStorage. Goes below zero (overtime)
 * instead of stopping.
 */
export const useCountdown = ({
  storageKey,
  getInitialSeconds,
  onElapsed,
}: UseCountdownOptions) => {
  const [isRunning, setIsRunning] = useState(false);
  const { value: stored, isInitialized } = useLocalStorage<number>(storageKey);

  const onElapsedRef = useRef(onElapsed);
  const getInitialSecondsRef = useRef(getInitialSeconds);
  useEffect(() => {
    onElapsedRef.current = onElapsed;
    getInitialSecondsRef.current = getInitialSeconds;
  });

  useEffect(() => {
    if (!isInitialized) return;
    if (typeof readStorage<number>(storageKey) !== "number") {
      writeStorage(storageKey, getInitialSecondsRef.current());
    }
  }, [isInitialized, storageKey]);

  useEffect(() => {
    if (!isRunning) return;

    let lastTickAt = Date.now();
    let carryMs = 0;
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = computeElapsed(now - lastTickAt, carryMs);
      lastTickAt = now;
      carryMs = elapsed.carryMs;
      if (elapsed.seconds <= 0) return;

      const current =
        readStorage<number>(storageKey) ?? getInitialSecondsRef.current();
      writeStorage(storageKey, current - elapsed.seconds);
      onElapsedRef.current?.(elapsed.seconds);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, storageKey]);

  const setSeconds = useCallback(
    (value: number) => writeStorage(storageKey, Math.round(value)),
    [storageKey],
  );

  const toggle = useCallback(() => setIsRunning((running) => !running), []);

  const seconds =
    typeof stored === "number" && Number.isFinite(stored) ? stored : 0;

  return {
    seconds,
    display: formatSecondsToHMS(seconds),
    isOvertime: seconds < 0,
    isRunning,
    setIsRunning,
    toggle,
    setSeconds,
    isInitialized,
  };
};

export type Countdown = ReturnType<typeof useCountdown>;
