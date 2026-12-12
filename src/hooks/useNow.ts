"use client";
import { useSyncExternalStore } from "react";

const REFRESH_MS = 60 * 1000;

let nowMs = 0;

const subscribe = (onChange: () => void) => {
  // Refresh on (re)subscribe so a remount never shows a stale time.
  nowMs = Date.now();
  const interval = setInterval(() => {
    nowMs = Date.now();
    onChange();
  }, REFRESH_MS);
  return () => clearInterval(interval);
};

const getSnapshot = () => {
  if (nowMs === 0) nowMs = Date.now();
  return nowMs;
};

const getServerSnapshot = () => 0;

/**
 * Current epoch ms, refreshed every minute; 0 during SSR and hydration.
 * Keeps Date.now() out of render bodies.
 */
export const useNow = () =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
