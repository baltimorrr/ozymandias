import { describe, expect, it } from "vitest";
import { isBalanceChanged } from "./studyStorage";

describe("isBalanceChanged", () => {
  it("keeps the balance on a first save that only sets weekly hours", () => {
    expect(isBalanceChanged(undefined, { hours: 0, minutes: 0 })).toBe(false);
  });

  it("resets when hours or minutes change", () => {
    expect(isBalanceChanged(undefined, { hours: 10, minutes: 0 })).toBe(true);
    expect(
      isBalanceChanged({ hours: 120, minutes: 0 }, { hours: 120, minutes: 30 }),
    ).toBe(true);
  });

  it("treats form strings and stored numbers alike", () => {
    expect(
      isBalanceChanged(
        { hours: 120, minutes: 0 },
        { hours: "120" as unknown as number, minutes: 0 },
      ),
    ).toBe(false);
  });
});
