"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";

// Fired on same-tab writes; the native "storage" event only reaches other tabs.
const LOCAL_STORAGE_EVENT = "local-storage";

const readRaw = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error);
    return null;
  }
};

const parseRaw = <T>(key: string, raw: string | null): T | undefined => {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`Error parsing localStorage key "${key}":`, error);
    return undefined;
  }
};

/** Reads a JSON value straight from localStorage (fresh, never a stale React copy). */
export const readStorage = <T>(key: string): T | undefined => {
  if (typeof window === "undefined") return undefined;
  return parseRaw<T>(key, readRaw(key));
};

/**
 * Writes a JSON value and notifies every `useLocalStorage(key)` reader in this
 * tab. Returns false when the write failed (e.g. storage full).
 */
export const writeStorage = <T>(key: string, value: T): boolean => {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(
      new CustomEvent(LOCAL_STORAGE_EVENT, { detail: { key } }),
    );
    return true;
  } catch (error) {
    console.error(`Error saving to localStorage key "${key}":`, error);
    return false;
  }
};

const subscribeToKey = (key: string, onChange: () => void) => {
  const onStorage = (event: StorageEvent) => {
    // key === null means another tab cleared the whole storage
    if (event.key === null || event.key === key) onChange();
  };
  const onLocalWrite = (event: Event) => {
    if ((event as CustomEvent<{ key: string }>).detail?.key === key) {
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_STORAGE_EVENT, onLocalWrite);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_STORAGE_EVENT, onLocalWrite);
  };
};

const noopSubscribe = () => () => {};

/** False during SSR and hydration, true once rendering on the client. */
export const useIsClient = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

/**
 * Subscribes to one localStorage key. All readers of the same key stay in sync,
 * in this tab (via LOCAL_STORAGE_EVENT) and across tabs (via "storage").
 */
export const useLocalStorage = <T>(key: string, initialValue?: T) => {
  const subscribe = useCallback(
    (onChange: () => void) => subscribeToKey(key, onChange),
    [key],
  );
  // The raw string is the snapshot: strings compare by value, so it is stable.
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
  const isInitialized = useIsClient();

  const value = useMemo(
    () => parseRaw<T>(key, raw) ?? initialValue,
    [key, raw, initialValue],
  );

  const setItem = useCallback(
    ({ key: targetKey, value }: { key: string; value: T }) =>
      writeStorage(targetKey, value),
    [],
  );

  const getItem = useCallback(
    ({ key: targetKey, initialValue }: { key: string; initialValue: T }) =>
      readStorage<T>(targetKey) ?? initialValue,
    [],
  );

  return { value, getItem, setItem, isInitialized };
};
