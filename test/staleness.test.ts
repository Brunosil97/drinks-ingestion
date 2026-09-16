import { describe, it, expect } from "vitest";
import { availabilityForMisses } from "../src/core/persist/staleness.js";

describe("availabilityForMisses (staleness state machine)", () => {
  it("keeps available on a single miss (noise tolerance)", () => {
    expect(availabilityForMisses(0)).toBe("available");
    expect(availabilityForMisses(1)).toBe("available");
  });
  it("goes stale at 2 misses", () => {
    expect(availabilityForMisses(2)).toBe("stale");
  });
  it("goes unavailable at 3+ misses", () => {
    expect(availabilityForMisses(3)).toBe("unavailable");
    expect(availabilityForMisses(7)).toBe("unavailable");
  });
});
