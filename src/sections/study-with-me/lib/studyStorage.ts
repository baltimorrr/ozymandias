import { readStorage, writeStorage } from "@/hooks/useLocalStorage";
import { addSecondsToLog, toDateKey } from "./studyWeeks";

export const STORAGE_KEYS = {
  settings: "studyWithMe",
  /** Study-hours bank in seconds. Negative means overtime. */
  timeLeft: "timeLeft",
  weeklyTopUp: "studyWeeklyTopUp",
  log: "studyLog",
  types: "studyTypes",
} as const;

export type StudySettings = {
  backgroundImage: string;
  /** Hours + minutes form the balance used by Reset and on first setup. */
  hours: number;
  minutes: number;
  /** Quota added to the bank every Monday. */
  weeklyHours?: number;
};

export type WeeklyTopUpState = {
  /** Monday (yyyy-MM-dd, local) of the last week the quota was applied for. */
  lastWeekStart: string;
  /** Weekly target in hours, keyed by week start. */
  targets: Record<string, number>;
};

/** Studied seconds keyed by local date (yyyy-MM-dd), then by type id. */
export type StudyLog = Record<string, Record<string, number>>;

/** Types are archived, never deleted, so history keeps names and colors. */
export type StudyType = { id: string; name: string; archived?: boolean };

export type StudyTypesState = { types: StudyType[]; selectedId: string };

export const DEFAULT_TYPE: StudyType = { id: "general", name: "General" };

export const DEFAULT_TIME_LEFT_SECONDS = 12 * 60 * 60;

export const settingsToSeconds = (
  settings?: Pick<StudySettings, "hours" | "minutes">,
) =>
  (Number(settings?.hours || 0) * 60 + Number(settings?.minutes || 0)) * 60;

/**
 * Saving settings resets the bank only when the configured hours/minutes
 * changed. Missing settings count as 0/0, which is what the form shows, so a
 * first save that only sets weekly hours keeps the current balance.
 */
export const isBalanceChanged = (
  previous: Pick<StudySettings, "hours" | "minutes"> | undefined,
  next: Pick<StudySettings, "hours" | "minutes">,
) =>
  Number(previous?.hours || 0) !== Number(next.hours || 0) ||
  Number(previous?.minutes || 0) !== Number(next.minutes || 0);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Current balance; falls back to configured hours/minutes, then 12h. */
export const readTimeLeft = (): number => {
  const stored = readStorage<number>(STORAGE_KEYS.timeLeft);
  if (isFiniteNumber(stored)) return stored;
  return (
    settingsToSeconds(readStorage<StudySettings>(STORAGE_KEYS.settings)) ||
    DEFAULT_TIME_LEFT_SECONDS
  );
};

export const readSelectedTypeId = () =>
  readStorage<StudyTypesState>(STORAGE_KEYS.types)?.selectedId ||
  DEFAULT_TYPE.id;

/** Adds studied seconds to today's log entry for the given type. */
export const addStudySeconds = (typeId: string, seconds: number, now: Date) => {
  if (seconds <= 0) return;
  const log = readStorage<StudyLog>(STORAGE_KEYS.log) ?? {};
  writeStorage(
    STORAGE_KEYS.log,
    addSecondsToLog(log, toDateKey(now), typeId, seconds),
  );
};
