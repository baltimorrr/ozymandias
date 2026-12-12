import {
  DEFAULT_TYPE,
  type StudyType,
  type StudyTypesState,
} from "./studyStorage";

export const MAX_TYPE_NAME_LENGTH = 40;

export type AddTypeError = "empty" | "too-long" | "duplicate";

export type AddTypeResult =
  | { ok: true; state: StudyTypesState }
  | { ok: false; error: AddTypeError };

const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

const sameName = (a: string, b: string) =>
  a.toLocaleLowerCase() === b.toLocaleLowerCase();

const activeTypesOf = (types: StudyType[]) =>
  types.filter((type) => !type.archived);

/** Called from event handlers only. Ids are safe CSS identifiers (chart keys). */
export const createTypeId = () =>
  `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Fills defaults and repairs a missing/archived selection or an all-archived list. */
export const normalizeTypesState = (
  raw?: Partial<StudyTypesState>,
): StudyTypesState => {
  let types =
    Array.isArray(raw?.types) && raw.types.length > 0
      ? raw.types
      : [DEFAULT_TYPE];

  if (activeTypesOf(types).length === 0) {
    types = types.map((type, index) =>
      index === 0 ? { ...type, archived: false } : type,
    );
  }

  const active = activeTypesOf(types);
  const selected =
    active.find((type) => type.id === raw?.selectedId) ?? active[0];
  return { types, selectedId: selected.id };
};

/**
 * Adds a type and selects it. A name matching an archived type restores it,
 * so its history and color are kept.
 */
export const addStudyType = (
  state: StudyTypesState,
  rawName: string,
  makeId: () => string = createTypeId,
): AddTypeResult => {
  const name = cleanName(rawName);
  if (!name) return { ok: false, error: "empty" };
  if (name.length > MAX_TYPE_NAME_LENGTH) {
    return { ok: false, error: "too-long" };
  }

  const existing = state.types.find((type) => sameName(type.name, name));
  if (existing && !existing.archived) return { ok: false, error: "duplicate" };

  if (existing) {
    return {
      ok: true,
      state: {
        types: state.types.map((type) =>
          type.id === existing.id ? { ...type, archived: false } : type,
        ),
        selectedId: existing.id,
      },
    };
  }

  const type: StudyType = { id: makeId(), name };
  return {
    ok: true,
    state: { types: [...state.types, type], selectedId: type.id },
  };
};

/** Hides a type from the dropdown. The last active type cannot be archived. */
export const archiveStudyType = (
  state: StudyTypesState,
  id: string,
): StudyTypesState => {
  const active = activeTypesOf(state.types);
  if (active.length <= 1 || !active.some((type) => type.id === id)) {
    return state;
  }

  const fallback = active.find((type) => type.id !== id)!;
  return {
    types: state.types.map((type) =>
      type.id === id ? { ...type, archived: true } : type,
    ),
    selectedId: state.selectedId === id ? fallback.id : state.selectedId,
  };
};

export const selectStudyType = (
  state: StudyTypesState,
  id: string,
): StudyTypesState =>
  activeTypesOf(state.types).some((type) => type.id === id)
    ? { ...state, selectedId: id }
    : state;
