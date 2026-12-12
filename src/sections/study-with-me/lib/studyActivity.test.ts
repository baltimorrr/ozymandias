import { describe, expect, it } from "vitest";
import { buildActivityCalendar, getActivityLevel } from "./studyActivity";

const HOUR = 3600;
// Saturday 2026-12-12, local time (month index 11 = December)
const nowMs = new Date(2026, 11, 12, 16, 0).getTime();

describe("getActivityLevel", () => {
  it.each([
    [0, 0],
    [-10, 0],
    [Number.NaN, 0],
    [1, 1],
    [HOUR - 1, 1],
    [HOUR, 2],
    [2 * HOUR, 3],
    [4 * HOUR - 1, 3],
    [4 * HOUR, 4],
    [10 * HOUR, 4],
  ])("maps %s seconds to level %s", (seconds, level) => {
    expect(getActivityLevel(seconds)).toBe(level);
  });
});

describe("buildActivityCalendar", () => {
  it("spans 53 Monday-first weeks ending today", () => {
    const { weeks } = buildActivityCalendar({}, nowMs);
    expect(weeks).toHaveLength(53);
    expect(weeks[0][0]?.dateKey).toBe("2025-12-08");
    expect(weeks[52][0]?.dateKey).toBe("2026-12-07");
    expect(weeks[52][5]?.dateKey).toBe("2026-12-12");
    // Sunday after today is in the future.
    expect(weeks[52][6]).toBeNull();
  });

  it("sums types per day and counts only days inside the range", () => {
    const calendar = buildActivityCalendar(
      {
        "2026-12-12": { general: HOUR, math: HOUR },
        "2026-06-01": { general: 30 * 60, bad: -5 },
        // Sunday before the first column, and tomorrow: both outside.
        "2025-12-07": { general: HOUR },
        "2026-12-13": { general: HOUR },
      },
      nowMs,
    );
    expect(calendar.weeks[52][5]).toEqual({
      dateKey: "2026-12-12",
      seconds: 2 * HOUR,
      level: 3,
    });
    expect(calendar.totalSeconds).toBe(2.5 * HOUR);
    expect(calendar.activeDays).toBe(2);
  });

  it("labels the first column of each month", () => {
    const { months } = buildActivityCalendar({}, nowMs);
    expect(months[0]).toEqual({ column: 0, label: "Dec" });
    expect(months[1]).toEqual({ column: 4, label: "Jan" });
    expect(months[11]).toEqual({ column: 47, label: "Nov" });
  });

  it("drops a month label on the last columns, where it would overflow", () => {
    // December 2026 starts at column 52, the final column.
    const { months } = buildActivityCalendar({}, nowMs);
    expect(months).toHaveLength(12);
    expect(months.at(-1)?.label).toBe("Nov");
  });

  it("drops the leading month label when the next one would overlap it", () => {
    // Monday 2026-12-28: first column starts 2025-12-29, next is 2026-01-05.
    const { months } = buildActivityCalendar(
      {},
      new Date(2026, 11, 28, 9, 0).getTime(),
    );
    expect(months[0]).toEqual({ column: 1, label: "Jan" });
  });
});
