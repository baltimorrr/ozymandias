"use client";
import { useCallback, useMemo } from "react";
import {
  readStorage,
  useLocalStorage,
  writeStorage,
} from "@/hooks/useLocalStorage";
import { STORAGE_KEYS, type StudyTypesState } from "../lib/studyStorage";
import {
  addStudyType,
  archiveStudyType,
  normalizeTypesState,
  selectStudyType,
  type AddTypeError,
} from "../lib/studyTypes";

// Mutations read storage fresh so they never act on a stale render copy.
const update = (change: (state: StudyTypesState) => StudyTypesState) =>
  writeStorage(
    STORAGE_KEYS.types,
    change(normalizeTypesState(readStorage(STORAGE_KEYS.types))),
  );

export const useStudyTypes = () => {
  const { value } = useLocalStorage<StudyTypesState>(STORAGE_KEYS.types);
  const state = useMemo(() => normalizeTypesState(value), [value]);
  const activeTypes = useMemo(
    () => state.types.filter((type) => !type.archived),
    [state],
  );
  const selectedType =
    activeTypes.find((type) => type.id === state.selectedId) ??
    activeTypes[0];

  const select = useCallback(
    (id: string) => update((current) => selectStudyType(current, id)),
    [],
  );

  const archive = useCallback(
    (id: string) => update((current) => archiveStudyType(current, id)),
    [],
  );

  /** Returns an error code, or null when the type was added and selected. */
  const add = useCallback((name: string): AddTypeError | null => {
    const result = addStudyType(
      normalizeTypesState(readStorage(STORAGE_KEYS.types)),
      name,
    );
    if (!result.ok) return result.error;
    writeStorage(STORAGE_KEYS.types, result.state);
    return null;
  }, []);

  return { activeTypes, selectedType, select, add, archive };
};
