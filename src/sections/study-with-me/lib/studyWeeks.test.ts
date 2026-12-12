import { describe, expect, it } from "vitest";
import {
  addSecondsToLog,
  aggregateWeeks,
  applyWeeklyTopUp,
  formatHoursMinutes,
  formatWeekProgress,
  formatWeekRange,
  getWeekTargetHours,
  getWeekStartKey,
  sanitizeWeeklyHours,
  setWeeklyTarget,
  weeksBetween,
} from "./studyWeeks";

const HOUR = 3600;
// Saturday 2026-12-12, local time (month index 11 = December)
const now = new Date(2026, 11, 12, 16, 0);
const currentWeek = "2026-12-07";

describe("getWeekStartKey", () => {
  it("keeps Sunday night in the week that started Monday", () => {
    expect(getWeekStartKey(new Date(2026, 11, 13, 23, 59))).toBe("2026-12-07");
  });

  it("starts a new week at Monday 00:00 local", () => {
    expect(getWeekStartKey(new Date(2026, 11, 14, 0, 0))).toBe("2026-12-14");
  });
});

describe("weeksBetween", () => {
  it("counts across a year boundary", () => {
    expect(weeksBetween("2026-12-28", "2027-01-04")).toBe(1);
  });
});

describe("applyWeeklyTopUp", () => {
  it("records the current week on first run without adding time", () => {
    const result = applyWeeklyTopUp(undefined, 20, now);
    expect(result).toEqual({
      changed: true,
      addSeconds: 0,
      next: { lastWeekStart: currentWeek, targets: { [currentWeek]: 20 } },
    });
  });

  it("does nothing within the same week", () => {
    const state = { lastWeekStart: currentWeek, targets: {} };
    expect(applyWeeklyTopUp(state, 20, now)).toEqual({
      changed: false,
      addSeconds: 0,
      next: state,
    });
  });

  it("adds one quota after one Monday", () => {
    const state = { lastWeekStart: "2026-11-30", targets: {} };
    const result = applyWeeklyTopUp(state, 20, now);
    expect(result.changed).toBe(true);
    expect(result.addSeconds).toBe(20 * HOUR);
    expect(result.next).toEqual({
      lastWeekStart: currentWeek,
      targets: { [currentWeek]: 20 },
    });
  });

  it("adds one quota per missed week", () => {
    const state = { lastWeekStart: "2026-11-16", targets: { "2026-11-16": 10 } };
    const result = applyWeeklyTopUp(state, 20, now);
    expect(result.addSeconds).toBe(3 * 20 * HOUR);
    expect(result.next.targets).toEqual({
      "2026-11-16": 10,
      "2026-11-23": 20,
      "2026-11-30": 20,
      [currentWeek]: 20,
    });
  });

  it("ignores a clock that moved backwards", () => {
    const state = { lastWeekStart: "2026-12-21", targets: {} };
    expect(applyWeeklyTopUp(state, 20, now).changed).toBe(false);
  });

  it("advances the week without adding time when weekly hours is 0", () => {
    const state = { lastWeekStart: "2026-11-23", targets: {} };
    const result = applyWeeklyTopUp(state, 0, now);
    expect(result.changed).toBe(true);
    expect(result.addSeconds).toBe(0);
    expect(result.next.lastWeekStart).toBe(currentWeek);
  });

  it("offsets overtime: -5h balance + 20h quota = 15h", () => {
    const state = { lastWeekStart: "2026-11-30", targets: {} };
    const balance = -5 * HOUR;
    expect(balance + applyWeeklyTopUp(state, 20, now).addSeconds).toBe(
      15 * HOUR,
    );
  });

  it("supports half hours", () => {
    const state = { lastWeekStart: "2026-11-30", targets: {} };
    expect(applyWeeklyTopUp(state, 1.5, now).addSeconds).toBe(5400);
  });
});

describe("setWeeklyTarget", () => {
  it("initialises state when missing", () => {
    expect(setWeeklyTarget(undefined, 25, now)).toEqual({
      lastWeekStart: currentWeek,
      targets: { [currentWeek]: 25 },
    });
  });

  it("keeps lastWeekStart and other targets", () => {
    const state = { lastWeekStart: currentWeek, targets: { "2026-11-30": 10 } };
    expect(setWeeklyTarget(state, 25, now)).toEqual({
      lastWeekStart: currentWeek,
      targets: { "2026-11-30": 10, [currentWeek]: 25 },
    });
  });
});

describe("sanitizeWeeklyHours", () => {
  it("clamps to 0..168 and rejects non-numbers", () => {
    expect(sanitizeWeeklyHours(-3)).toBe(0);
    expect(sanitizeWeeklyHours(500)).toBe(168);
    expect(sanitizeWeeklyHours("abc")).toBe(0);
    expect(sanitizeWeeklyHours("20")).toBe(20);
  });
});

describe("addSecondsToLog", () => {
  it("accumulates per date and type without touching other entries", () => {
    const log = { "2026-12-11": { general: 100 } };
    const once = addSecondsToLog(log, "2026-12-12", "t-code", 5);
    const twice = addSecondsToLog(once, "2026-12-12", "t-code", 5);
    expect(twice).toEqual({
      "2026-12-11": { general: 100 },
      "2026-12-12": { "t-code": 10 },
    });
    expect(log).toEqual({ "2026-12-11": { general: 100 } });
  });
});

describe("aggregateWeeks", () => {
  const nowMs = now.getTime();

  it("returns a fixed window with empty weeks filled, oldest first", () => {
    const weeks = aggregateWeeks({ "2026-11-24": { general: 60 } }, nowMs, 4);
    expect(weeks.map((week) => week.weekStart)).toEqual([
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      currentWeek,
    ]);
    expect(weeks[1]).toEqual({
      weekStart: "2026-11-23",
      totalSeconds: 60,
      byType: { general: 60 },
    });
    expect(weeks[0].totalSeconds).toBe(0);
  });

  it("splits Sunday and Monday into different weeks and sums per type", () => {
    const weeks = aggregateWeeks(
      {
        "2026-12-06": { general: 100 },
        "2026-12-07": { general: 10, "t-code": 30 },
        "2026-12-12": { "t-code": 20 },
      },
      nowMs,
      2,
    );
    expect(weeks).toEqual([
      { weekStart: "2026-11-30", totalSeconds: 100, byType: { general: 100 } },
      {
        weekStart: currentWeek,
        totalSeconds: 60,
        byType: { general: 10, "t-code": 50 },
      },
    ]);
  });

  it("groups a week spanning the new year", () => {
    const weeks = aggregateWeeks(
      { "2026-12-30": { general: 10 }, "2027-01-02": { general: 5 } },
      new Date(2027, 0, 3, 12).getTime(),
      1,
    );
    expect(weeks).toEqual([
      { weekStart: "2026-12-28", totalSeconds: 15, byType: { general: 15 } },
    ]);
  });

  it("covers every week from the earliest log when no window is given", () => {
    const weeks = aggregateWeeks({ "2026-11-17": { general: 5 } }, nowMs);
    expect(weeks.map((week) => week.weekStart)).toEqual([
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      currentWeek,
    ]);
  });

  it("returns only the current week for an empty log and skips bad entries", () => {
    expect(aggregateWeeks({}, nowMs)).toEqual([
      { weekStart: currentWeek, totalSeconds: 0, byType: {} },
    ]);
    expect(
      aggregateWeeks({ garbage: { general: 5 }, "2026-12-08": { general: -3 } }, nowMs),
    ).toEqual([{ weekStart: currentWeek, totalSeconds: 0, byType: {} }]);
  });
});

describe("formatHoursMinutes", () => {
  it("formats hours and minutes compactly", () => {
    expect(formatHoursMinutes(0)).toBe("0m");
    expect(formatHoursMinutes(45 * 60)).toBe("45m");
    expect(formatHoursMinutes(2 * HOUR)).toBe("2h");
    expect(formatHoursMinutes(12 * HOUR + 30 * 60 + 59)).toBe("12h 30m");
  });
});

describe("formatWeekRange", () => {
  it("formats Monday to Sunday", () => {
    expect(formatWeekRange("2026-12-07")).toBe("Dec 7 – Dec 13, 2026");
  });
});

describe("getWeekTargetHours", () => {
  it("uses the recorded target, else the current weekly setting", () => {
    expect(getWeekTargetHours({ [currentWeek]: 15 }, currentWeek, 20)).toBe(15);
    expect(getWeekTargetHours({ [currentWeek]: 0 }, currentWeek, 20)).toBe(0);
    expect(getWeekTargetHours({}, currentWeek, 20)).toBe(20);
    expect(getWeekTargetHours(undefined, currentWeek, 20)).toBe(20);
  });
});

describe("formatWeekProgress", () => {
  it("includes the target when there is one", () => {
    expect(formatWeekProgress(3.5 * HOUR, 20)).toBe("3h 30m of 20h this week");
    expect(formatWeekProgress(0, 1.5)).toBe("0m of 1.5h this week");
  });

  it("omits the target when it is 0", () => {
    expect(formatWeekProgress(45 * 60, 0)).toBe("45m this week");
  });
});
