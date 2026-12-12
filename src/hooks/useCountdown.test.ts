import { describe, expect, it } from "vitest";
import { MAX_TICK_GAP_MS, computeElapsed } from "./useCountdown";

describe("computeElapsed", () => {
  it("counts a normal one-second tick", () => {
    expect(computeElapsed(1000, 0)).toEqual({ seconds: 1, carryMs: 0 });
  });

  it("carries leftover milliseconds into the next tick", () => {
    const first = computeElapsed(1400, 0);
    expect(first).toEqual({ seconds: 1, carryMs: 400 });
    expect(computeElapsed(1700, first.carryMs)).toEqual({
      seconds: 2,
      carryMs: 100,
    });
  });

  it("counts a throttled background-tab tick", () => {
    expect(computeElapsed(60_000, 0)).toEqual({ seconds: 60, carryMs: 0 });
  });

  it("drops gaps longer than the cap (device sleep)", () => {
    expect(computeElapsed(MAX_TICK_GAP_MS + 1, 500)).toEqual({
      seconds: 0,
      carryMs: 0,
    });
  });

  it("drops a clock that moved backwards", () => {
    expect(computeElapsed(-1000, 0)).toEqual({ seconds: 0, carryMs: 0 });
  });
});
