import { addDays, addWeeks, format, startOfISOWeek, subWeeks } from "date-fns";
import type { StudyLog } from "./studyStorage";
import { toDateKey } from "./studyWeeks";

/** 52 full weeks plus the current one, like GitHub's year view. */
export const ACTIVITY_WEEKS = 53;

/** Columns a month label ("Dec") needs before it overlaps the next. */
const LABEL_COLUMNS = 3;

export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

/** Minimum hours for levels 2, 3 and 4. Any time studied at all is level 1. */
const LEVEL_MIN_HOURS = [1, 2, 4] as const;

/** Legend text per level, kept next to the thresholds it describes. */
export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  0: "No study",
  1: "Under 1h",
  2: "1–2h",
  3: "2–4h",
  4: "4h or more",
};

export const getActivityLevel = (seconds: number): ActivityLevel => {
  if (!(seconds > 0)) return 0;
  const hours = seconds / 3600;
  return (1 +
    LEVEL_MIN_HOURS.filter((min) => hours >= min).length) as ActivityLevel;
};

export type ActivityDay = {
  dateKey: string;
  seconds: number;
  level: ActivityLevel;
};

export type ActivityCalendar = {
  /** One column per ISO week, oldest first; rows run Mon→Sun, null after today. */
  weeks: (ActivityDay | null)[][];
  /** Month labels and the column each starts at. */
  months: { column: number; label: string }[];
  totalSeconds: number;
  activeDays: number;
};

const sumDaySeconds = (byType: Record<string, number> | undefined) =>
  Object.values(byType ?? {}).reduce(
    (sum, seconds) =>
      Number.isFinite(seconds) && seconds > 0 ? sum + seconds : sum,
    0,
  );

/**
 * Lays the daily log out as a week-column calendar ending at the week of
 * `nowMs`. A month label sits on the first column whose Monday falls in that
 * month. A label without room to fit (next to the following label, or at the
 * end of the grid) is dropped instead of overflowing.
 */
export const buildActivityCalendar = (
  log: StudyLog,
  nowMs: number,
  weekCount = ACTIVITY_WEEKS,
): ActivityCalendar => {
  const today = toDateKey(new Date(nowMs));
  const firstMonday = subWeeks(startOfISOWeek(new Date(nowMs)), weekCount - 1);
  const months: ActivityCalendar["months"] = [];
  let totalSeconds = 0;
  let activeDays = 0;

  const weeks = Array.from({ length: weekCount }, (_, column) => {
    const monday = addWeeks(firstMonday, column);
    if (
      column === 0 ||
      monday.getMonth() !== addWeeks(monday, -1).getMonth()
    ) {
      months.push({ column, label: format(monday, "MMM") });
    }

    return Array.from({ length: 7 }, (_, row): ActivityDay | null => {
      const dateKey = toDateKey(addDays(monday, row));
      // yyyy-MM-dd keys sort chronologically as strings.
      if (dateKey > today) return null;
      const seconds = sumDaySeconds(log[dateKey]);
      if (seconds > 0) {
        totalSeconds += seconds;
        activeDays += 1;
      }
      return { dateKey, seconds, level: getActivityLevel(seconds) };
    });
  });

  if (months.length > 1 && months[1].column - months[0].column < LABEL_COLUMNS) {
    months.shift();
  }
  const last = months[months.length - 1];
  if (last && weekCount - last.column < LABEL_COLUMNS) months.pop();

  return { weeks, months, totalSeconds, activeDays };
};
