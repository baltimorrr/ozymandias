import { describe, expect, it } from "vitest";
import { DEFAULT_TYPE, type StudyTypesState } from "./studyStorage";
import {
  addStudyType,
  archiveStudyType,
  normalizeTypesState,
  selectStudyType,
} from "./studyTypes";

const makeId = () => "t-new";

const twoTypes: StudyTypesState = {
  types: [DEFAULT_TYPE, { id: "t-code", name: "Programming" }],
  selectedId: "t-code",
};

describe("normalizeTypesState", () => {
  it("defaults to General", () => {
    expect(normalizeTypesState(undefined)).toEqual({
      types: [DEFAULT_TYPE],
      selectedId: DEFAULT_TYPE.id,
    });
  });

  it("repairs a dangling or archived selection", () => {
    expect(normalizeTypesState({ ...twoTypes, selectedId: "gone" }).selectedId).toBe(
      "general",
    );
    const archivedSelected = {
      types: [DEFAULT_TYPE, { id: "t-code", name: "Programming", archived: true }],
      selectedId: "t-code",
    };
    expect(normalizeTypesState(archivedSelected).selectedId).toBe("general");
  });

  it("restores one type when every type is archived", () => {
    const state = normalizeTypesState({
      types: [{ ...DEFAULT_TYPE, archived: true }],
      selectedId: "general",
    });
    expect(state.types[0].archived).toBe(false);
    expect(state.selectedId).toBe("general");
  });
});

describe("addStudyType", () => {
  it("trims, collapses spaces and selects the new type", () => {
    const result = addStudyType(twoTypes, "  learning   chinese ", makeId);
    expect(result).toEqual({
      ok: true,
      state: {
        types: [...twoTypes.types, { id: "t-new", name: "learning chinese" }],
        selectedId: "t-new",
      },
    });
  });

  it("rejects empty, too long and duplicate (case-insensitive) names", () => {
    expect(addStudyType(twoTypes, "   ", makeId)).toEqual({
      ok: false,
      error: "empty",
    });
    expect(addStudyType(twoTypes, "x".repeat(41), makeId)).toEqual({
      ok: false,
      error: "too-long",
    });
    expect(addStudyType(twoTypes, "programming", makeId)).toEqual({
      ok: false,
      error: "duplicate",
    });
  });

  it("restores an archived type with the same name", () => {
    const archived = archiveStudyType(twoTypes, "t-code");
    const result = addStudyType(archived, "PROGRAMMING", makeId);
    expect(result.ok && result.state).toEqual({
      types: [DEFAULT_TYPE, { id: "t-code", name: "Programming", archived: false }],
      selectedId: "t-code",
    });
  });
});

describe("archiveStudyType", () => {
  it("moves the selection off an archived selected type", () => {
    const state = archiveStudyType(twoTypes, "t-code");
    expect(state.selectedId).toBe("general");
    expect(state.types[1].archived).toBe(true);
  });

  it("keeps the last active type", () => {
    const single = { types: [DEFAULT_TYPE], selectedId: "general" };
    expect(archiveStudyType(single, "general")).toBe(single);
  });
});

describe("selectStudyType", () => {
  it("selects an active type and ignores archived or unknown ids", () => {
    expect(selectStudyType(twoTypes, "general").selectedId).toBe("general");
    const archived = archiveStudyType(twoTypes, "t-code");
    expect(selectStudyType(archived, "t-code")).toBe(archived);
    expect(selectStudyType(twoTypes, "nope")).toBe(twoTypes);
  });
});
