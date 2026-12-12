import {
  addDays,
  addWeeks,
  differenceInCalendarISOWeeks,
  format,
  isValid,
  parseISO,
  startOfISOWeek,
  subWeeks,
} from "date-fns";
import type { StudyLog, WeeklyTopUpState } from "./studyStorage";

const SECONDS_PER_HOUR = 60 * 60;
export const MAX_WEEKLY_HOURS = 7 * 24;

/** Local calendar date key. parseISO() reads it back as local midnight. */
export const toDateKey = (date: Date) => format(date, "yyyy-MM-dd");

/** Monday (ISO week start, local time) of the week containing `date`. */
export const getWeekStartKey = (date: Date) =>
  toDateKey(startOfISOWeek(date));

export const weeksBetween = (fromKey: string, toKey: string) =>
  differenceInCalendarISOWeeks(parseISO(toKey), parseISO(fromKey));

export const sanitizeWeeklyHours = (hours: unknown) => {
  const value = Number(hours);
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), MAX_WEEKLY_HOURS);
};

export type WeeklyTopUpResult = {
  changed: boolean;
  addSeconds: number;
  next: WeeklyTopUpState;
};

/**
 * Adds one weekly quota per Monday passed since the last applied week.
 * First run only records the current week: no retroactive top-up.
 * Same week or a clock moved backwards leaves the state unchanged.
 */
export const applyWeeklyTopUp = (
  state: WeeklyTopUpState | undefined,
  weeklyHours: number,
  now: Date,
): WeeklyTopUpResult => {
  const currentWeek = getWeekStartKey(now);
  const hours = sanitizeWeeklyHours(weeklyHours);

  if (!state?.lastWeekStart) {
    return {
      changed: true,
      addSeconds: 0,
      next: {
        lastWeekStart: currentWeek,
        targets: { ...state?.targets, [currentWeek]: hours },
      },
    };
  }

  const elapsedWeeks = weeksBetween(state.lastWeekStart, currentWeek);
  if (elapsedWeeks <= 0) return { changed: false, addSeconds: 0, next: state };

  const lastWeek = parseISO(state.lastWeekStart);
  const targets = { ...state.targets };
  for (let week = 1; week <= elapsedWeeks; week++) {
    targets[toDateKey(addWeeks(lastWeek, week))] = hours;
  }

  return {
    changed: true,
    addSeconds: Math.round(elapsedWeeks * hours * SECONDS_PER_HOUR),
    next: { lastWeekStart: currentWeek, targets },
  };
};

/** Records a changed weekly target for the current week (no balance change). */
export const setWeeklyTarget = (
  state: WeeklyTopUpState | undefined,
  weeklyHours: number,
  now: Date,
): WeeklyTopUpState => {
  const currentWeek = getWeekStartKey(now);
  return {
    lastWeekStart: state?.lastWeekStart ?? currentWeek,
    targets: {
      ...state?.targets,
      [currentWeek]: sanitizeWeeklyHours(weeklyHours),
    },
  };
};

export type WeekSummary = {
  weekStart: string;
  totalSeconds: number;
  /** Seconds per type id. */
  byType: Record<string, number>;
};

/**
 * Groups the daily log into ISO weeks, oldest first, ending at the week of
 * `nowMs`. With `weeks`, returns exactly that many weeks (gaps filled with 0);
 * without it, every week from the earliest logged week.
 */
export const aggregateWeeks = (
  log: StudyLog,
  nowMs: number,
  weeks?: number,
): WeekSummary[] => {
  const summaries = new Map<string, WeekSummary>();
  for (const [dateKey, byType] of Object.entries(log)) {
    const date = parseISO(dateKey);
    if (!isValid(date)) continue;
    const weekStart = getWeekStartKey(date);
    const summary = summaries.get(weekStart) ?? {
      weekStart,
      totalSeconds: 0,
      byType: {},
    };
    for (const [typeId, seconds] of Object.entries(byType ?? {})) {
      if (!Number.isFinite(seconds) || seconds <= 0) continue;
      summary.byType[typeId] = (summary.byType[typeId] ?? 0) + seconds;
      summary.totalSeconds += seconds;
    }
    summaries.set(weekStart, summary);
  }

  const currentWeek = startOfISOWeek(new Date(nowMs));
  const earliestWeek = [...summaries.keys()].sort()[0];
  const count =
    weeks ??
    (earliestWeek
      ? Math.max(weeksBetween(earliestWeek, toDateKey(currentWeek)) + 1, 1)
      : 1);

  return Array.from({ length: count }, (_, index) => {
    const weekStart = toDateKey(subWeeks(currentWeek, count - 1 - index));
    return (
      summaries.get(weekStart) ?? { weekStart, totalSeconds: 0, byType: {} }
    );
  });
};

/** "12h 30m", "2h", "45m", "0m". */
export const formatHoursMinutes = (seconds: number) => {
  const totalMinutes = Math.floor(Math.max(0, seconds) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return `${minutes}m`;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
};

/** A week's target: the hours recorded for it, else the current weekly setting. */
export const getWeekTargetHours = (
  targets: Record<string, number> | undefined,
  weekStart: string,
  weeklyHours: number,
) => targets?.[weekStart] ?? weeklyHours;

/** "3h 30m of 20h this week", or "3h 30m this week" without a target. */
export const formatWeekProgress = (studiedSeconds: number, targetHours: number) =>
  targetHours > 0
    ? `${formatHoursMinutes(studiedSeconds)} of ${targetHours}h this week`
    : `${formatHoursMinutes(studiedSeconds)} this week`;

/** "Dec 7 – Dec 13, 2026" */
export const formatWeekRange = (weekStart: string) => {
  const start = parseISO(weekStart);
  return `${format(start, "MMM d")} – ${format(addDays(start, 6), "MMM d, yyyy")}`;
};

export const addSecondsToLog = (
  log: StudyLog,
  dateKey: string,
  typeId: string,
  seconds: number,
): StudyLog => {
  const day = log[dateKey] ?? {};
  return {
    ...log,
    [dateKey]: { ...day, [typeId]: (day[typeId] ?? 0) + seconds },
  };
};
