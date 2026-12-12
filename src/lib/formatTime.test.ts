import { describe, expect, it } from "vitest";
import { formatSecondsToHMS } from "./formatTime";

describe("formatSecondsToHMS", () => {
  it("pads zero", () => {
    expect(formatSecondsToHMS(0)).toBe("00:00:00");
  });

  it("formats seconds, minutes and hours", () => {
    expect(formatSecondsToHMS(59)).toBe("00:00:59");
    expect(formatSecondsToHMS(3600)).toBe("01:00:00");
    expect(formatSecondsToHMS(120 * 3600 + 61)).toBe("120:01:01");
  });

  it("keeps hours unbounded past a month", () => {
    expect(formatSecondsToHMS(1000 * 3600)).toBe("1000:00:00");
  });

  it("prefixes overtime with +", () => {
    expect(formatSecondsToHMS(-5400)).toBe("+01:30:00");
  });
});
